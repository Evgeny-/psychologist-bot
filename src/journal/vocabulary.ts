import { readFileSync } from 'node:fs';
import { setImmediate } from 'node:timers/promises';
import { gunzipSync } from 'node:zlib';
import type Database from 'better-sqlite3';
import { wordForm, wordKey, wordLanguage, type VocabularyLanguage } from './words.js';

type WordKind = 'word' | 'marker';
type EntryText = { date: string; text: string };
type WordCount = { count: number; days: number; firstDay: string; lastDay: string; forms: Map<string, number> };
type Sample = { total: number; entries: number; days: number; lastDay: string; markerHits: number;
  words: Map<string, WordCount>; markers: Map<string, WordCount> };
type Reference = { total: number; words: Map<string, { label: string; count: number }> };
type Token = { form: string; language?: VocabularyLanguage; start: number; end: number };
type Sentence = { text: string; tokens: Token[]; language: VocabularyLanguage };
type Frequency = {
  key: string; label: string; count: number; days: number; rate: number; referenceRate: number | null;
  ratio: number | null;
};
type Personal = Frequency & { usualRate: number; usualRatio: number | null; firstDay: string };

const READABLE = /(?<![\p{L}\p{N}])[\p{L}\p{M}]+(?:['’‐‑-][\p{L}\p{M}]+)*(?![\p{L}\p{N}])/gu;
const referenceDir = new URL('../../assets/journal/vocabulary-reference/', import.meta.url);
const references = new Map<VocabularyLanguage, Reference>();
const sentenceBoundaries = new Intl.Segmenter('und', { granularity: 'sentence' });
const markers: Record<VocabularyLanguage, string[]> = {
  ru: ['ну', 'вот', 'короче', 'значит', 'типа', 'как бы', 'то есть', 'в общем', 'в принципе',
    'на самом деле', 'так сказать', 'знаешь', 'собственно', 'получается', 'эм', 'ээ', 'э-э'],
  en: ['um', 'uh', 'erm', 'well', 'like', 'you know', 'i mean', 'kind of', 'sort of', 'basically', 'actually', 'literally'],
};
const markerWords = { ru: new Set(markers.ru), en: new Set(markers.en) };
// Words the diary uses to give its daily scores ("настроение 6, тревога — единичка"). They would top every list.
const scoreWords: Record<VocabularyLanguage, string[]> = {
  ru: ['метрика', 'настроение', 'продуктивность', 'продуктивный', 'рутина', 'тревога', 'тревожность', 'стресс', 'оценка', 'балл',
    'единичка', 'двойка', 'двоечка', 'тройка', 'троечка', 'четвёрка', 'четвёрочка', 'пятёрка', 'пятёрочка', 'шестёрка',
    'шестёрочка', 'семёрка', 'семёрочка', 'восьмёрка', 'восьмёрочка', 'девятка', 'девяточка', 'десятка', 'десяточка',
    'ноль', 'два', 'три', 'четыре', 'пять', 'шесть', 'семь', 'восемь', 'девять', 'десять', 'половина', 'поставлю'],
  en: ['metric', 'mood', 'productivity', 'productive', 'routine', 'anxiety', 'stress', 'score', 'rating',
    'zero', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'half'],
};
const excluded = {
  ru: new Set(scoreWords.ru.map(word => wordKey(word, 'ru'))),
  en: new Set(scoreWords.en.map(word => wordKey(word, 'en'))),
};
function markerLengths(phrases: string[]) {
  const starts = new Map<string, number>();
  for (const phrase of phrases) {
    const [first, ...rest] = phrase.split(' ');
    starts.set(first, Math.max(starts.get(first) ?? 0, rest.length));
  }
  return starts;
}
const markerStarts = { ru: markerLengths(markers.ru), en: markerLengths(markers.en) };

function referenceFor(language: VocabularyLanguage) {
  const cached = references.get(language);
  if (cached) return cached;
  const [header, ...rows] = gunzipSync(readFileSync(new URL(language + '.tsv.gz', referenceDir))).toString('utf8').trimEnd().split('\n');
  const reference: Reference = { total: Number(header), words: new Map() };
  for (const row of rows) {
    const [key, label, count] = row.split('\t');
    reference.words.set(key, { label, count: Number(count) });
  }
  references.set(language, reference);
  return reference;
}

export function shiftVocabularyMonth(month: string, offset: number) {
  const date = new Date(month + '-01T12:00:00Z');
  date.setUTCMonth(date.getUTCMonth() + offset);
  return date.toISOString().slice(0, 7);
}

function languageBalance(tokens: Token[]) {
  let balance = 0;
  for (const token of tokens) balance += token.language === 'ru' ? 1 : token.language === 'en' ? -1 : 0;
  return balance;
}

function sentences(body: string): Sentence[] {
  // Transcripts mark sounds in brackets, such as [вздыхает]. Those are not words that were said.
  const text = body.normalize('NFC').replace(/https?:\/\/[^\s]+|[\w.+-]{1,64}@[\w.-]{1,253}\.[a-z]{2,}|\[[^[\]\n]{1,60}\]/giu, ' ');
  const pieces = [...sentenceBoundaries.segment(text)].map(({ segment }) => {
    const tokens = [...segment.matchAll(READABLE)].map(match => {
      const form = wordForm(match[0]);
      const start = match.index;
      return { form, start, end: start + match[0].length, language: wordLanguage(form) };
    });
    return { text: segment, tokens, balance: languageBalance(tokens) };
  });
  const entryBalance = pieces.reduce((sum, sentence) => sum + sentence.balance, 0);
  return pieces.map(piece => ({
    ...piece, language: (piece.balance || entryBalance) >= 0 ? 'ru' : 'en',
  }));
}

function walkMarkers(sentence: Sentence, visit: (key: string, first: Token, last: Token) => void) {
  const { text, tokens, language } = sentence;
  for (let index = 0; index < tokens.length; index++) {
    const first = tokens[index];
    if (first.language !== language) continue;
    let key = first.form;
    const remaining = markerStarts[language].get(key);
    if (remaining === undefined) continue;
    if (markerWords[language].has(key)) visit(key, first, first);
    for (let end = index + 1; end <= index + remaining && end < tokens.length; end++) {
      const token = tokens[end];
      if (token.language !== language || !/^\s+$/.test(text.slice(tokens[end - 1].end, token.start))) break;
      key += ' ' + token.form;
      if (markerWords[language].has(key)) visit(key, first, token);
    }
  }
}

function emptySample(): Sample {
  return { total: 0, entries: 0, days: 0, lastDay: '', markerHits: 0, words: new Map(), markers: new Map() };
}

function mergeCounts(target: Map<string, WordCount>, source: Map<string, WordCount>) {
  for (const [key, tally] of source) {
    const current = target.get(key);
    if (!current) {
      target.set(key, { ...tally, forms: new Map(tally.forms) });
      continue;
    }
    current.count += tally.count;
    current.days += tally.days;
    if (tally.firstDay < current.firstDay) current.firstDay = tally.firstDay;
    if (tally.lastDay > current.lastDay) current.lastDay = tally.lastDay;
    for (const [form, count] of tally.forms) current.forms.set(form, (current.forms.get(form) ?? 0) + count);
  }
}

// Months never share a day, so day counts add up across them.
function mergeSamples(samples: Sample[]) {
  const total = emptySample();
  for (const sample of samples) {
    total.total += sample.total;
    total.entries += sample.entries;
    total.days += sample.days;
    total.markerHits += sample.markerHits;
    if (sample.lastDay > total.lastDay) total.lastDay = sample.lastDay;
    mergeCounts(total.words, sample.words);
    mergeCounts(total.markers, sample.markers);
  }
  return total;
}

export function monthsBetween(from: string, to: string) {
  const months = [];
  for (let month = from; month <= to; month = shiftVocabularyMonth(month, 1)) months.push(month);
  return months;
}

function addHit(counts: Map<string, WordCount>, key: string, form: string, date: string) {
  let tally = counts.get(key);
  if (!tally) {
    tally = { count: 0, days: 0, firstDay: date, lastDay: '', forms: new Map() };
    counts.set(key, tally);
  }
  tally.count++;
  if (tally.lastDay !== date) {
    tally.lastDay = date;
    tally.days++;
  }
  tally.forms.set(form, (tally.forms.get(form) ?? 0) + 1);
}

function orderedForms(tally: WordCount | undefined) {
  return [...(tally?.forms ?? [])].sort((a, b) => b[1] - a[1]);
}

function frequency(sample: Sample, reference: Reference, key: string, kind: WordKind): Frequency {
  const tally = (kind === 'word' ? sample.words : sample.markers).get(key);
  const known = kind === 'word' ? reference.words.get(key) : undefined;
  const referenceRate = known ? 1000 * known.count / reference.total : null;
  const count = tally?.count ?? 0;
  const rate = sample.total ? 1000 * count / sample.total : 0;
  return {
    key, label: orderedForms(tally)[0]?.[0] ?? known?.label ?? key, count, days: tally?.days ?? 0,
    rate, referenceRate, ratio: referenceRate === null ? null : rate / referenceRate,
  };
}

// Binomial log-likelihood ratio against the reference rate, used only to order results.
function strength(found: number, expected: number, total: number) {
  const contribution = (count: number, target: number) => count ? count * Math.log(count / target) : 0;
  return 2 * (contribution(found, expected) + contribution(total - found, total - expected));
}

export class Vocabulary {
  private months = new Map<string, Promise<Record<VocabularyLanguage, Sample>>>();
  private stems = { ru: new Map<string, string>(), en: new Map<string, string>() };
  private seenVersion?: number;
  private readMonth: Database.Statement<[string, string], EntryText>;

  constructor(private db: Database.Database, bodySql: string) {
    this.readMonth = db.prepare(`
      SELECT date, ${bodySql} AS text FROM entries e WHERE date >= ? AND date < ? ORDER BY date, id
    `);
  }

  private samples(month: string) {
    const version = this.db.pragma('data_version', { simple: true }) as number;
    if (version !== this.seenVersion) {
      this.months.clear();
      this.seenVersion = version;
    }
    const previous = this.months.get(month);
    if (previous) {
      this.months.delete(month);
      this.months.set(month, previous);
      return previous;
    }
    const pending = this.countMonth(month).catch(error => {
      if (this.months.get(month) === pending) this.months.delete(month);
      throw error;
    });
    this.months.set(month, pending);
    if (this.months.size > 120) this.months.delete(this.months.keys().next().value!);
    return pending;
  }

  private stem(form: string, language: VocabularyLanguage) {
    const cache = this.stems[language];
    const cached = cache.get(form);
    if (cached !== undefined) return cached;
    const stem = wordKey(form, language);
    if (cache.size < 60_000) cache.set(form, stem);
    return stem;
  }

  private async countMonth(month: string) {
    const samples = { ru: emptySample(), en: emptySample() };
    const entries = this.readMonth.all(month + '-01', shiftVocabularyMonth(month, 1) + '-01');
    let deadline = performance.now() + 10;
    for (const entry of entries) {
      if (performance.now() >= deadline) {
        await setImmediate();
        deadline = performance.now() + 10;
      }
      const used = new Set<VocabularyLanguage>();
      for (const sentence of sentences(entry.text)) {
        const { language, tokens } = sentence;
        const sample = samples[language];
        for (const token of tokens) {
          if (token.language !== language) continue;
          const key = this.stem(token.form, language);
          if (!key) continue;
          addHit(sample.words, key, token.form, entry.date);
          used.add(language);
          sample.total++;
        }
        walkMarkers(sentence, key => {
          sample.markerHits++;
          addHit(sample.markers, key, key, entry.date);
        });
      }
      for (const language of used) {
        const sample = samples[language];
        sample.entries++;
        if (sample.lastDay !== entry.date) {
          sample.days++;
          sample.lastDay = entry.date;
        }
      }
    }
    return samples;
  }

  private bounds() {
    const row = this.db.prepare('SELECT MIN(date) AS first, MAX(date) AS last FROM entries').get() as { first: string | null; last: string | null };
    return row.first && row.last ? { first: row.first.slice(0, 7), last: row.last.slice(0, 7) } : null;
  }

  private async range(from: string, to: string, language: VocabularyLanguage | 'both') {
    const parts = [];
    for (const month of monthsBetween(from, to)) parts.push(await this.samples(month));
    if (language === 'both') return { ru: mergeSamples(parts.map(part => part.ru)), en: mergeSamples(parts.map(part => part.en)) };
    const merged = mergeSamples(parts.map(part => part[language]));
    return { ru: merged, en: merged };
  }

  async summary(from: string, to: string, requested: VocabularyLanguage | 'auto', fallback: VocabularyLanguage) {
    const both = await this.range(from, to, 'both');
    const language = requested !== 'auto' ? requested :
      both.ru.total === both.en.total ? fallback : both.ru.total > both.en.total ? 'ru' : 'en';
    const sample = both[language];
    const skip = excluded[language];
    const reference = referenceFor(language);
    const most = [...sample.words.keys()].filter(key => !skip.has(key))
      .map(key => frequency(sample, reference, key, 'word')).sort((a, b) => b.count - a.count);
    const more = most.filter(row => row.days >= 2 && row.count >= 3 && row.ratio !== null && row.ratio >= 1.5);
    const less: Frequency[] = [];
    if (sample.total) {
      for (const [key, known] of reference.words) {
        const expected = sample.total * known.count / reference.total;
        if (expected < 5) break;
        if (skip.has(key)) continue;
        if ((sample.words.get(key)?.count ?? 0) <= expected / 1.5) less.push(frequency(sample, reference, key, 'word'));
      }
    }
    const strongest = (rows: Frequency[]) => rows.map(row => ({
      row, score: strength(row.count, sample.total * row.referenceRate! / 1000, sample.total),
    })).sort((a, b) => b.score - a.score).slice(0, 50).map(item => item.row);
    const expressions = [...sample.markers.keys()].map(key => frequency(sample, reference, key, 'marker'))
      .sort((a, b) => b.count - a.count);

    // Your own writing outside the period is the baseline for spikes. New words never appeared before it.
    const bounds = this.bounds();
    const before = bounds && from > bounds.first ? (await this.range(bounds.first, shiftVocabularyMonth(from, -1), language))[language] : emptySample();
    const after = bounds && to < bounds.last ? (await this.range(shiftVocabularyMonth(to, 1), bounds.last, language))[language] : emptySample();
    const usual = mergeSamples([before, after]);
    // Spikes and new words are about subjects, so the most common words of the language stay out of them.
    const topical = (row: Frequency) => (row.referenceRate === null || row.referenceRate < .25) &&
      !/-(?:то|таки|либо|нибудь)$|^(?:по|кое)-|^[эмаы]+(?:-[эмаы]+)+$/.test(row.key);
    const personal = (row: Frequency): Personal => {
      const usualCount = usual.words.get(row.key)?.count ?? 0;
      const usualRate = usual.total ? 1000 * usualCount / usual.total : 0;
      return { ...row, usualRate, usualRatio: usualCount ? row.rate / usualRate : null, firstDay: sample.words.get(row.key)!.firstDay };
    };
    const spikes = usual.total < 2_000 ? [] : most
      .filter(row => row.days >= 2 && row.count >= 3 && topical(row))
      .map(row => {
        const smoothed = ((usual.words.get(row.key)?.count ?? 0) + .5) / usual.total;
        return { row, smoothed, score: row.count / sample.total > smoothed ? strength(row.count, sample.total * smoothed, sample.total) : 0 };
      })
      .filter(item => item.row.count / sample.total >= 2 * item.smoothed && item.score > 10)
      .sort((a, b) => b.score - a.score).slice(0, 50).map(item => personal(item.row));
    const fresh = before.total < 2_000 ? [] : most
      .filter(row => row.count >= 2 && topical(row) && !before.words.has(row.key))
      .sort((a, b) => b.days - a.days || b.count - a.count).slice(0, 50).map(personal);
    return {
      from, to, language, words: sample.total, entries: sample.entries, days: sample.days,
      distinct: [...sample.words.keys()].filter(key => !skip.has(key)).length,
      markerRate: sample.total ? 1000 * sample.markerHits / sample.total : 0,
      lists: { spikes, fresh, more: strongest(more), less: strongest(less), most: most.slice(0, 50), markers: expressions },
    };
  }

  async detail(from: string, to: string, language: VocabularyLanguage, kind: WordKind, key: string) {
    const reference = referenceFor(language);
    const sample = (await this.range(from, to, language))[language];
    if (kind === 'marker' ? !markerWords[language].has(key) : !sample.words.has(key) && !reference.words.has(key)) return null;
    const selected = frequency(sample, reference, key, kind);
    const bounds = this.bounds();
    const firstMonth = bounds?.first ?? from;
    const lastMonth = monthsBetween(from, to).length >= 12 ? from : shiftVocabularyMonth(to, -11);
    const start = [lastMonth, shiftVocabularyMonth(to, -59), firstMonth].sort().at(-1)!;
    const history = [];
    let firstUse: string | null = null;
    let usualCount = 0;
    let usualTotal = 0;
    for (const item of monthsBetween(firstMonth, bounds?.last ?? to)) {
      const month = (await this.samples(item))[language];
      const tally = (kind === 'word' ? month.words : month.markers).get(key);
      firstUse ??= tally?.firstDay ?? null;
      if (item < from || item > to) {
        usualCount += tally?.count ?? 0;
        usualTotal += month.total;
      }
      if (item >= start && item <= to) {
        const count = tally?.count ?? 0;
        history.push({ month: item, count, words: month.total, rate: month.total ? 1000 * count / month.total : null });
      }
    }
    const forms = kind === 'word' ? orderedForms(sample.words.get(key)).slice(0, 6).map(([form, count]) => ({ form, count })) : [];
    const examples = selected.count ? await this.examples(from, to, language, kind, key) : [];
    return {
      ...selected, forms, history, examples, firstUse,
      usualRate: usualTotal ? 1000 * usualCount / usualTotal : null,
    };
  }

  private async examples(from: string, to: string, language: VocabularyLanguage, kind: WordKind, key: string) {
    const days = new Map<string, { date: string; before: string; match: string; after: string }>();
    const entries = this.readMonth.all(from + '-01', shiftVocabularyMonth(to, 1) + '-01');
    let deadline = performance.now() + 10;
    for (const entry of entries) {
      if (performance.now() >= deadline) {
        await setImmediate();
        deadline = performance.now() + 10;
      }
      for (const sentence of sentences(entry.text)) {
        if (sentence.language !== language) continue;
        let found: [Token, Token] | undefined;
        if (kind === 'marker') walkMarkers(sentence, (marker, first, last) => {
          if (marker === key) found ??= [first, last];
        });
        else {
          const hit = sentence.tokens.find(token => token.language === language && this.stem(token.form, language) === key);
          if (hit) found = [hit, hit];
        }
        if (!found) continue;
        const start = found[0].start;
        const end = found[1].end;
        days.set(entry.date, {
          date: entry.date,
          before: (start > 85 ? '…' : '') + sentence.text.slice(Math.max(0, start - 85), start).trimStart(),
          match: sentence.text.slice(start, end),
          after: sentence.text.slice(end, end + 105).trimEnd() + (sentence.text.length - end > 105 ? '…' : ''),
        });
        break;
      }
    }
    return [...days.values()].slice(-6).reverse();
  }
}
