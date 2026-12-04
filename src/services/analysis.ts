import type { Api } from 'grammy';
import { createLLMProvider, createAllLLMProviders, type LLMProvider, type LLMUsage } from '../providers/llm/index.js';
import { getDailySystemPrompt } from '../prompts/daily.js';
import { todayLocal, shiftLocalDate } from '../utils/date.js';
import { config } from '../config.js';
import { t } from '../i18n/index.js';
import { sendRawHtmlMessages, markdownToHtml } from '../utils/telegram.js';
import type { Queries } from '../db/queries.js';
import { queries } from '../db/index.js';
import { sendAudioReply } from './audio-replies.js';
import { buildSystemPromptWithUserMemory, sanitizeDailyMemorySummary } from './memory-context.js';
import { buildPatternContextBlock } from './patterns.js';
import { buildMorningQuestionsBlock } from './morning-questions.js';
import { isOrbitThemeKey } from '../prompts/orbits.js';
import { findSimilarEpisodes, embedEntryText, computeEntryVector, storeEntryVector } from './similarity.js';
import { parseJsonResponse, stripJsonBlock } from '../utils/json.js';
import { logError, logInfo, logWarn } from '../utils/logger.js';

interface ThoughtRecord {
  thought?: string;
  distortion?: string;
  evidence_for?: string[];
  evidence_against?: string[];
  alternative?: string;
  belief_question?: string;
}

interface SayInstead {
  quote?: string;
  kind?: 'label' | 'should';
  say?: string;
}

interface AnalysisResult {
  sentiment?: string;
  emotions?: string[];
  triggers?: string[];
  wins?: string[];
  distortions?: Array<{ type: string; quote: string; reframe: string }>;
  gratitude?: string[];
  action_items?: string[];
  topics?: string[];
  orbit_themes?: string[];
  gratitude_count?: number;
  metrics?: {
    mood?: number | null;
    anxiety?: number | null;
    stress?: number | null;
    productivity?: number | null;
    routine?: number | null;
  };
  daily_memory_summary?: string;
  thought_record?: ThoughtRecord | null;
  say_instead?: SayInstead | null;
  credits?: string[];
  closing_question?: string | null;
  analysis_text?: string;
  reply_audio_requested?: boolean;
}

export interface ExtractedMetrics {
  mood?: number;
  anxiety?: number;
  stress?: number;
  productivity?: number;
  routine?: number;
}

interface ParsedAnalysisResponse {
  parsed: AnalysisResult | null;
  freeform: string;
  metrics: ExtractedMetrics;
  wantsAudioReply: boolean;
  parsedJson: boolean;
}

function extractFreeformAnalysis(text: string, parsed: AnalysisResult | null): string {
  if (typeof parsed?.analysis_text === 'string' && parsed.analysis_text.trim()) {
    return parsed.analysis_text.trim();
  }
  const afterJson = stripJsonBlock(text);
  return afterJson || text;
}

function extractMetrics(parsed: AnalysisResult | null): ExtractedMetrics {
  const m = parsed?.metrics;
  if (!m) return {};
  const result: ExtractedMetrics = {};
  if (typeof m.mood === 'number' && m.mood >= 0 && m.mood <= 10) result.mood = m.mood;
  if (typeof m.anxiety === 'number' && m.anxiety >= 0 && m.anxiety <= 10) result.anxiety = m.anxiety;
  if (typeof m.stress === 'number' && m.stress >= 0 && m.stress <= 10) result.stress = m.stress;
  if (typeof m.productivity === 'number' && m.productivity >= 0 && m.productivity <= 10) result.productivity = m.productivity;
  if (typeof m.routine === 'number' && m.routine >= 0 && m.routine <= 10) result.routine = m.routine;
  return result;
}

/**
 * Drop a question the reply ends on, unless he asked to be asked.
 *
 * 0 of 25 closing questions got an answer in two months, and a reply that ends on one reads
 * as a questionnaire. The prompt now defaults closing_question to null and forbids ending on a
 * question; this is the backstop for the habit, which the model keeps even when told. Only the
 * trailing sentence goes (or the trailing paragraph, when it is nothing but questions), and a
 * reply that is a single question is left alone rather than emptied.
 */
export function stripTrailingQuestion(text: string): string {
  let out = text.trimEnd();
  const endsWithQuestion = (s: string) => /\?["»”)]*$/.test(s);
  for (let i = 0; i < 3 && endsWithQuestion(out); i++) {
    const paras = out.split(/\n{2,}/);
    const last = paras[paras.length - 1];
    const m = last.match(/^([\s\S]*[.!?…»”)])\s+[^.!?…\n]*\?["»”)]*$/);
    if (m) {
      paras[paras.length - 1] = m[1];
    } else if (paras.length > 1) {
      paras.pop();
    } else {
      break;
    }
    const next = paras.join('\n\n').trimEnd();
    if (!next) break;
    out = next;
  }
  return out;
}

function parseAnalysisResponse(responseText: string): ParsedAnalysisResponse {
  const parsed = parseJsonResponse<AnalysisResult>(responseText);
  const rawFreeform = extractFreeformAnalysis(responseText, parsed);
  const askedFor = typeof parsed?.closing_question === 'string' && parsed.closing_question.trim() !== '';
  const freeform = askedFor ? rawFreeform : stripTrailingQuestion(rawFreeform);
  if (freeform !== rawFreeform) logInfo('analysis.trailing_question_stripped', { removed: rawFreeform.slice(freeform.length).trim().slice(0, 200) });
  const metrics = extractMetrics(parsed);

  return {
    parsed,
    freeform,
    metrics,
    wantsAudioReply: parsed?.reply_audio_requested === true,
    parsedJson: parsed !== null,
  };
}

/** Keep only known taxonomy keys (the model occasionally invents labels), max 3. */
function sanitizeOrbitThemes(themes: unknown): string[] {
  if (!Array.isArray(themes)) return [];
  return themes.filter(isOrbitThemeKey).slice(0, 3);
}

function saveAnalysis(entryId: number, response: ParsedAnalysisResponse, llm: LLMProvider): ExtractedMetrics {
  const { parsed, freeform, metrics } = response;
  const orbitThemes = sanitizeOrbitThemes(parsed?.orbit_themes);
  const gratitude = Array.isArray(parsed?.gratitude)
    ? parsed.gratitude.filter(item => typeof item === 'string').map(item => item.trim()).filter(Boolean)
    : [];
  const thoughtRecord = parsed?.thought_record;

  queries.insertAnalysis({
    entry_id: entryId,
    analysis_text: freeform,
    sentiment: parsed?.sentiment,
    distortions_json: parsed?.distortions?.length ? JSON.stringify(parsed.distortions) : undefined,
    topics_json: parsed?.topics?.length ? JSON.stringify(parsed.topics) : undefined,
    action_items_json: parsed?.action_items?.length ? JSON.stringify(parsed.action_items) : undefined,
    emotions_json: parsed?.emotions?.length ? JSON.stringify(parsed.emotions) : undefined,
    triggers_json: parsed?.triggers?.length ? JSON.stringify(parsed.triggers) : undefined,
    wins_json: parsed?.wins?.length ? JSON.stringify(parsed.wins) : undefined,
    orbit_themes_json: orbitThemes.length ? JSON.stringify(orbitThemes) : undefined,
    closing_question: typeof parsed?.closing_question === 'string' && parsed.closing_question.trim()
      ? parsed.closing_question.trim()
      : undefined,
    say_instead_json: (() => {
      const valid = validSayInstead(parsed);
      return valid ? JSON.stringify(valid) : undefined;
    })(),
    gratitude_count: parsed?.gratitude_count ?? gratitude.length,
    gratitude_json: gratitude.length ? JSON.stringify(gratitude) : undefined,
    thought_record_json: thoughtRecord && typeof thoughtRecord === 'object' && !Array.isArray(thoughtRecord)
      ? JSON.stringify(thoughtRecord) : undefined,
    llm_provider: llm.providerName,
    llm_model: llm.modelName,
  });

  return metrics;
}

function saveDailyMemorySummary(date: string, entryId: number, parsed: AnalysisResult | null, llm: LLMProvider): boolean {
  if (typeof parsed?.daily_memory_summary !== 'string') return false;
  const summary = sanitizeDailyMemorySummary(parsed.daily_memory_summary);
  if (!summary) return false;

  queries.upsertDailyMemory({
    date,
    summary,
    source_entry_id: entryId,
    llm_provider: llm.providerName,
    llm_model: llm.modelName,
  });
  return true;
}

/**
 * Persist the one behavioural signal the analysis still extracts: external credits — proof
 * sourced from someone other than him. Runs at most once per entry (first successful provider)
 * so compare mode does not double-count, and is fail-soft: a broken signal must never cost the
 * user their analysis reply.
 *
 * The contract, the label review and the slot used to be recorded here too. They lived on
 * buttons he tapped by reflex and in report counters he called dry, and were retired with the
 * morning message.
 */
function applyDailySignals(entryId: number, date: string, parsed: AnalysisResult | null): void {
  if (!parsed) return;
  try {
    const credits = Array.isArray(parsed.credits) ? parsed.credits : [];
    for (const credit of credits.slice(0, 5)) {
      if (typeof credit !== 'string') continue;
      const text = credit.trim();
      if (!text) continue;
      queries.insertCredit({ entry_id: entryId, date, text: text.slice(0, 500) });
    }
    if (credits.length) logInfo('credits.recorded', { entryId, count: credits.length });
  } catch (err) {
    logWarn('credits.apply_failed', { entryId, reason: err instanceof Error ? err.message : String(err) });
  }
}

function formatUsage(usage?: LLMUsage): string {
  if (!usage) return '';
  return ` | ${usage.inputTokens}in/${usage.outputTokens}out | $${usage.costUsd.toFixed(5)}`;
}

const escapeTg = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

/**
 * One replacement sentence a day, no matter how many entries the day has.
 *
 * Six voice notes in one morning produced three different sentences for the same verdict about
 * himself, thirty-seven minutes apart. The prompt says once a day; this is the backstop, and it
 * drops the field before it is persisted so the count stays honest for the next entry.
 */
function capSayInsteadPerDay(date: string, entryId: number, parsed: AnalysisResult | null): void {
  if (!parsed?.say_instead) return;
  try {
    if (queries.hasSayInsteadForDate(date, entryId)) {
      logInfo('say_instead.capped', { entryId, date });
      parsed.say_instead = null;
    }
  } catch (err) {
    logWarn('say_instead.cap_failed', { entryId, reason: err instanceof Error ? err.message : String(err) });
  }
}

/**
 * The say-instead pair, but only when it is actually usable.
 *
 * Both halves have to be there: without the verbatim quote he cannot tell which of his own
 * sentences is being answered, and without the replacement there is nothing to say out loud.
 * The length cap is the same one the prompt states — a line he has to read is a line he will
 * not say, and the whole point is that it gets spoken.
 */
function validSayInstead(parsed: AnalysisResult | null): { quote: string; kind: string; say: string } | null {
  const raw = parsed?.say_instead;
  const quote = typeof raw?.quote === 'string' ? raw.quote.trim() : '';
  const say = typeof raw?.say === 'string' ? raw.say.trim() : '';
  if (!quote || !say) return null;
  if (say.split(/\s+/).length > 16) return null;
  if (!refersToSelf(quote)) return null;
  return { quote, kind: raw?.kind === 'should' ? 'should' : 'label', say };
}

/**
 * Is the quoted sentence about the speaker at all?
 *
 * On the first run the model reached for this field on two entries where the harsh label was
 * aimed at other people — strangers on a street, a partner during a fight. Answering those with
 * a softer sentence to recite is the bot policing how he talks about other people, which is
 * moralising and would cost the diary its use. The prompt forbids it; this is the backstop,
 * and it is deliberately blunt: no first-person marker anywhere in the quote, no field.
 */
function refersToSelf(quote: string): boolean {
  const boundary = (word: string) => `(?<![\\p{L}])${word}(?![\\p{L}])`;
  // Reflexives are deliberately absent: Russian "себя" binds to whatever the subject is, so
  // "ведут себя как обезьяны" is about them, not about him — the exact false positive this guard exists for.
  const ru = ['я', 'мне', 'меня', 'мной', 'мой', 'моя', 'моё', 'мои'];
  const en = ['i', 'me', 'my', 'myself'];
  const re = new RegExp([...ru, ...en].map(boundary).join('|'), 'iu');
  return re.test(quote);
}

function formatMetricsLine(metrics: ExtractedMetrics): string {
  const short = t().metricShort;
  const parts: Array<[string, number]> = [];
  if (metrics.mood !== undefined) parts.push([short.mood, metrics.mood]);
  if (metrics.anxiety !== undefined) parts.push([short.anxiety, metrics.anxiety]);
  if (metrics.stress !== undefined) parts.push([short.stress, metrics.stress]);
  if (metrics.productivity !== undefined) parts.push([short.productivity, metrics.productivity]);
  if (metrics.routine !== undefined) parts.push([short.routine, metrics.routine]);
  if (parts.length === 0) return '';
  // Monospace so the numbers line up under each other across days.
  return `<pre>${parts.map(([k, v]) => `${k} ${v}`).join('   ')}</pre>`;
}

/**
 * Distortions with their quotes and reframes.
 *
 * The model has been producing these on every entry since March and they were written straight
 * to SQLite and never rendered — the chat only ever saw the prose. This is the material he asked
 * for six separate times in threads ("добавь деталей", "детальнее плиз").
 */
function formatDistortions(parsed: AnalysisResult | null): string {
  const items = (parsed?.distortions ?? []).filter(
    (d) => d && typeof d.quote === 'string' && d.quote.trim() && typeof d.reframe === 'string' && d.reframe.trim(),
  );
  if (items.length === 0) return '';

  const body = items
    .slice(0, 5)
    .map((d) => {
      const type = typeof d.type === 'string' && d.type.trim() ? ` <i>${escapeTg(d.type.trim())}</i>` : '';
      return `<blockquote>${escapeTg(d.quote.trim())}</blockquote>${type}\n${escapeTg(d.reframe.trim())}`;
    })
    .join('\n\n');
  return `<b>${t().thoughtsOfDayHeader} — ${items.length}</b>\n${body}`;
}

/**
 * The line he is meant to say out loud, not read.
 *
 * His own sentence goes in the quote so he can recognise it; the replacement goes in bold
 * underneath, because that is the half with a job to do. It is deliberately not nicer than what
 * he said — repeating a sentence you do not believe produces counter-argument rather than
 * comfort, which is the documented failure mode of positive self-statements. It is only more
 * precise: this episode instead of the whole person, today instead of always.
 */
function formatSayInstead(parsed: AnalysisResult | null): string {
  const item = validSayInstead(parsed);
  if (!item) return '';
  const s = t();
  return `<b>${s.sayInsteadHeader}</b>\n<blockquote>${escapeTg(item.quote)}</blockquote>\n<b>${escapeTg(item.say)}</b>`;
}

/**
 * Compose the evening reply.
 *
 * The prose goes first because it is what shows up in the notification preview.
 * No collapsing anywhere — he said he would expand everything or read nothing, so hiding content
 * only costs a tap. Every analysis in the corpus fits one message even fully expanded.
 */
export function renderAnalysisMessage(
  freeform: string,
  parsed: AnalysisResult | null,
  metrics: ExtractedMetrics,
): string {
  const blocks = [
    markdownToHtml(freeform),
    formatDistortions(parsed),
    formatSayInstead(parsed),
    formatMetricsLine(metrics),
  ].filter((b) => b.trim());
  return blocks.join('\n\n');
}

function getYesterdayDate(date: string): string {
  return shiftLocalDate(date, -1);
}

function withTimeout<T>(promise: Promise<T>, ms: number, fallback: T): Promise<T> {
  return new Promise<T>((resolve) => {
    const timer = setTimeout(() => resolve(fallback), ms);
    promise.then(
      (value) => { clearTimeout(timer); resolve(value); },
      () => { clearTimeout(timer); resolve(fallback); },
    );
  });
}

/**
 * Questions already asked recently. Repetition is the documented failure mode of this
 * channel: the same recommendation three times does not raise the odds of action, it
 * lowers trust in every message that follows.
 */
function buildAlreadyAskedBlock(source: Queries): string | null {
  try {
    const questions = source.getRecentClosingQuestions(10);
    if (questions.length === 0) return null;
    const header = config.language === 'ru'
      ? '--- УЖЕ СПРОШЕНО (не повторяй ни один из этих вопросов — ни дословно, ни по смыслу) ---'
      : '--- ALREADY ASKED (do not repeat any of these — neither verbatim nor in meaning) ---';
    return `${header}\n${questions.map((q) => `- ${q}`).join('\n')}`;
  } catch (err) {
    logWarn('analysis.context.already_asked_failed', { reason: err instanceof Error ? err.message : String(err) });
    return null;
  }
}

/**
 * How to address the user in the say-instead line.
 *
 * The name lives in the server environment, never in the repository, and never in the prompt
 * constant — it is user data. With no name configured the prompt falls back to plain second
 * person, which still carries most of the distancing effect.
 */
function buildAddressBlock(): string | null {
  const name = config.userName.trim();
  if (!name) return null;
  return config.language === 'ru'
    ? `--- ОБРАЩЕНИЕ: ${name} ---`
    : `--- ADDRESS: ${name} ---`;
}

/** Replacements already offered, so the same sentence is not handed back every evening. */
function buildAlreadyOfferedBlock(source: Queries): string | null {
  try {
    const recent = source.getRecentSayInstead(10);
    if (recent.length === 0) return null;
    const header = config.language === 'ru'
      ? '--- УЖЕ ПРЕДЛАГАЛ (не повторяй эти замены) ---'
      : '--- ALREADY OFFERED (do not repeat these replacements) ---';
    return `${header}\n${recent.map((r) => `- «${r.quote}» → «${r.say}»`).join('\n')}`;
  } catch (err) {
    logWarn('analysis.context.already_offered_failed', { reason: err instanceof Error ? err.message : String(err) });
    return null;
  }
}

function buildYesterdayIntentionsBlock(yesterday: string, source: Queries): string | null {
  try {
    const items = source.getActionItemsForDate(yesterday).slice(0, 5);
    if (items.length === 0) return null;
    const header = config.language === 'ru'
      ? '--- ВЧЕРАШНИЕ НАМЕРЕНИЯ (спроси об одном, если уместно) ---'
      : "--- YESTERDAY'S INTENTIONS (ask about one, if fitting) ---";
    return `${header}\n${items.map((i) => `- ${i}`).join('\n')}`;
  } catch (err) {
    logWarn('analysis.context.intentions_failed', { reason: err instanceof Error ? err.message : String(err) });
    return null;
  }
}

// Exported for the prompt-eval harness (scripts/eval-analysis.ts), which rebuilds
// real prompts against a DB dump.
export async function buildUserPromptWithContext(
  text: string,
  date: string,
  entryId: number,
  entryVector: Float32Array | null,
  source: Queries = queries,
): Promise<string> {
  const earlier = source.getEarlierEntriesForDate(date, entryId);
  const yesterday = getYesterdayDate(date);
  const yesterdayEntries = source.getEntriesByDateRange(yesterday, yesterday);

  const sections: string[] = [];

  const entryRow = source.getEntryById(entryId);
  const entryTime = entryRow?.local_time;
  if (entryTime) {
    sections.push(config.language === 'ru'
      ? `[Время записи: ${entryTime}]`
      : `[Entry time: ${entryTime}]`);
  }

  // He answers the morning questions with an ordinary entry and does not say which question
  // he is answering, so the analysis has to be told what was asked.
  const morningBlock = buildMorningQuestionsBlock(date, entryRow?.created_at, source);
  if (morningBlock) sections.push(morningBlock);

  const intentionsBlock = buildYesterdayIntentionsBlock(yesterday, source);
  if (intentionsBlock) sections.push(intentionsBlock);

  const patternBlock = buildPatternContextBlock(config.language, source);
  if (patternBlock) sections.push(patternBlock);

  const alreadyAskedBlock = buildAlreadyAskedBlock(source);
  const addressBlock = buildAddressBlock();
  const alreadyOfferedBlock = buildAlreadyOfferedBlock(source);
  if (alreadyAskedBlock) sections.push(alreadyAskedBlock);
  if (addressBlock) sections.push(addressBlock);
  if (alreadyOfferedBlock) sections.push(alreadyOfferedBlock);

  // Orbit tags are still recorded per entry (reports and the deep-report use them),
  // but the per-theme day counter is no longer fed back into the reply: the model
  // kept naming it ("this theme has held for 37 days") under the wrong plot.

  const similarBlock = entryVector
    ? await withTimeout(
        findSimilarEpisodes(text, { excludeEntryId: entryId, queryVec: entryVector }, source),
        4000,
        null,
      )
    : null;
  if (similarBlock) sections.push(similarBlock);

  let yesterdayBlock: string | null = null;
  if (yesterdayEntries.length > 0) {
    const yesterdayTranscripts = yesterdayEntries
      .map((e, i) => `[${config.language === 'ru' ? 'Вчерашняя запись' : 'Yesterday entry'} ${i + 1}]\n${e.transcript || e.raw_text || ''}`)
      .join('\n\n---\n\n');
    yesterdayBlock = config.language === 'ru'
      ? `--- КОНТЕКСТ: записи ЗА ВЧЕРА (только для фоновой связи мыслей, НЕ анализируй их, НЕ упоминай явно) ---\n\n${yesterdayTranscripts}\n\n--- КОНЕЦ ВЧЕРАШНЕГО КОНТЕКСТА ---`
      : `--- BACKGROUND CONTEXT: yesterday's entries (for continuity only — do NOT analyze them, do NOT reference them explicitly) ---\n\n${yesterdayTranscripts}\n\n--- END YESTERDAY CONTEXT ---`;
  }

  let earlierBlock: string | null = null;
  if (earlier.length > 0) {
    const contextParts = earlier.map((e, i) => {
      const entryText = e.transcript || e.raw_text || '';
      let part = `[Earlier entry ${i + 1}]\n${entryText}`;
      // Labelled as the bot's own wording, so the model does not quote it back
      // to the user as "you said yourself".
      if (e.analysis_text) {
        part += config.language === 'ru'
          ? `\n\n[Твой прошлый ответ]\n${e.analysis_text}`
          : `\n\n[Your previous reply]\n${e.analysis_text}`;
      }
      return part;
    });
    earlierBlock = config.language === 'ru'
      ? `--- КОНТЕКСТ: предыдущие записи за сегодня (только для справки, НЕ анализируй их повторно) ---\n\n${contextParts.join('\n\n---\n\n')}\n\n--- ТЕКУЩАЯ ЗАПИСЬ (анализируй именно её) ---`
      : `--- CONTEXT: earlier entries from today (for reference only, do NOT re-analyze them) ---\n\n${contextParts.join('\n\n---\n\n')}\n\n--- CURRENT ENTRY (analyze this one) ---`;
  }

  if (yesterdayBlock) {
    const estimatedTotal = text.length + yesterdayBlock.length + (earlierBlock?.length ?? 0);
    if (estimatedTotal <= 100_000) {
      sections.push(yesterdayBlock);
    }
  }

  if (earlierBlock) sections.push(earlierBlock);

  if (sections.length === 0) return text;

  return sections.join('\n\n') + '\n\n' + text;
}

export function buildAnalysisSystemPrompt(entryDate: string, source: Queries = queries): string {
  return buildSystemPromptWithUserMemory(
    getDailySystemPrompt(config.language),
    entryDate,
    { includeReferenceDate: false },
    source,
  );
}

export async function analyzeEntry(
  api: Api,
  chatId: number,
  entryId: number,
  text: string,
  threadId: number,
  replyToMessageId?: number,
  date?: string,
): Promise<ExtractedMetrics> {
  const entryDate = date || todayLocal();
  const systemPrompt = buildAnalysisSystemPrompt(entryDate);
  // One embedding call per entry: the same vector serves the similarity lookup below
  // and is persisted afterwards for future lookups.
  const entryVector = await withTimeout(
    computeEntryVector(text).catch((err) => {
      logWarn('similarity.embed_failed', { entryId, reason: err instanceof Error ? err.message : String(err) });
      return null;
    }),
    4000,
    null,
  );
  const userPrompt = await buildUserPromptWithContext(text, entryDate, entryId, entryVector);

  if (entryVector) {
    try {
      storeEntryVector(entryId, entryVector);
    } catch (err) {
      logWarn('similarity.store_failed', { entryId, reason: err instanceof Error ? err.message : String(err) });
    }
  } else {
    // Vector unavailable (timeout / transient error): retry in the background so the
    // entry still becomes searchable later.
    embedEntryText(entryId, text).catch((err) => {
      logWarn('similarity.embed_failed', { entryId, reason: err instanceof Error ? err.message : String(err) });
    });
  }

  // Save user's diary entry as first thread message
  queries.insertThreadMessage({
    thread_id: threadId,
    role: 'user',
    content: text,
  });
  logInfo('llm.analysis.start', {
    chatId,
    entryId,
    threadId,
    replyToMessageId,
    entryDate,
    inputChars: text.length,
    promptChars: userPrompt.length,
    systemChars: systemPrompt.length,
    compareMode: config.compareMode,
  });

  if (config.compareMode) {
    return analyzeCompare(api, chatId, entryId, entryDate, userPrompt, systemPrompt, threadId, replyToMessageId);
  }

  const llm = createLLMProvider();
  const start = Date.now();
  const result = await llm.analyze(userPrompt, systemPrompt);
  const parsedResponse = parseAnalysisResponse(result.text);
  if (!parsedResponse.parsedJson) {
    logWarn('llm.analysis.parse_fallback', {
      chatId,
      entryId,
      threadId,
      provider: llm.providerName,
      model: llm.modelName,
      outputChars: result.text.length,
    });
  }
  capSayInsteadPerDay(entryDate, entryId, parsedResponse.parsed);

  const metrics = saveAnalysis(entryId, parsedResponse, llm);
  const dailyMemorySaved = saveDailyMemorySummary(entryDate, entryId, parsedResponse.parsed, llm);
  applyDailySignals(entryId, entryDate, parsedResponse.parsed);

  // Save analysis as assistant message in thread
  const freeform = parsedResponse.freeform;
  queries.insertThreadMessage({
    thread_id: threadId,
    role: 'assistant',
    content: freeform,
    llm_provider: llm.providerName,
    llm_model: llm.modelName,
  });

  // No technical header: it used to occupy the first line, which is the only part visible in
  // the notification preview, and spent it on the cost of the API call.
  const rendered = renderAnalysisMessage(freeform, parsedResponse.parsed, metrics);
  await sendRawHtmlMessages(api, chatId, rendered, replyToMessageId);
  logInfo('llm.analysis.complete', {
    chatId,
    entryId,
    threadId,
    replyToMessageId,
    provider: llm.providerName,
    model: llm.modelName,
    elapsedMs: Date.now() - start,
    outputChars: freeform.length,
    parsedJson: parsedResponse.parsedJson,
    wantsAudioReply: parsedResponse.wantsAudioReply,
    metricsExtracted: Object.keys(metrics).length,
    dailyMemorySaved,
    thoughtRecord: !!parsedResponse.parsed?.thought_record,
    closingQuestion: !!parsedResponse.parsed?.closing_question,
    inputTokens: result.usage?.inputTokens,
    outputTokens: result.usage?.outputTokens,
    costUsd: result.usage?.costUsd?.toFixed(5),
  });

  if (parsedResponse.wantsAudioReply) {
    await sendAudioReply(api, chatId, freeform, replyToMessageId).catch(async (err) => {
      logError('tts.reply.failed', err, { chatId, entryId, threadId, replyToMessageId });
      await sendRawHtmlMessages(api, chatId, t().audioReplyUnavailable, replyToMessageId).catch(() => {});
    });
  }
  return metrics;
}

async function analyzeCompare(
  api: Api,
  chatId: number,
  entryId: number,
  entryDate: string,
  text: string,
  systemPrompt: string,
  threadId: number,
  replyToMessageId?: number,
): Promise<ExtractedMetrics> {
  const providers = createAllLLMProviders();

  const results = await Promise.allSettled(
    providers.map(async (llm) => {
      const start = Date.now();
      const result = await llm.analyze(text, systemPrompt);
      const elapsed = ((Date.now() - start) / 1000).toFixed(1);
      return { result, llm, elapsed };
    }),
  );

  let threadSaved = false;
  let firstMetrics: ExtractedMetrics = {};
  let audioSent = false;

  for (let i = 0; i < results.length; i++) {
    const settled = results[i];
    const provider = providers[i];
    const label = `${provider.providerName} (${provider.modelName})`;

    if (settled.status === 'fulfilled') {
      const { result, llm, elapsed } = settled.value;
      const parsedResponse = parseAnalysisResponse(result.text);
      if (!parsedResponse.parsedJson) {
        logWarn('llm.analysis.compare_parse_fallback', {
          chatId,
          entryId,
          threadId,
          provider: llm.providerName,
          model: llm.modelName,
          outputChars: result.text.length,
        });
      }
      capSayInsteadPerDay(entryDate, entryId, parsedResponse.parsed);
      const metrics = saveAnalysis(entryId, parsedResponse, llm);

      if (!threadSaved) {
        firstMetrics = metrics;
      }

      const freeform = parsedResponse.freeform;

      // Save first successful provider's response as thread context for follow-up chat.
      // Behavioural signals are recorded only once per entry (first successful provider).
      if (!threadSaved) {
        const dailyMemorySaved = saveDailyMemorySummary(entryDate, entryId, parsedResponse.parsed, llm);
        applyDailySignals(entryId, entryDate, parsedResponse.parsed);
        queries.insertThreadMessage({
          thread_id: threadId,
          role: 'assistant',
          content: freeform,
          llm_provider: llm.providerName,
          llm_model: llm.modelName,
        });
        threadSaved = true;
        logInfo('daily_memory.compare_saved', {
          entryId,
          threadId,
          provider: llm.providerName,
          model: llm.modelName,
          saved: dailyMemorySaved,
        });
      }
      const meta = `<blockquote>${label} | ${elapsed}s${formatUsage(result.usage)}</blockquote>`;
      const rendered = renderAnalysisMessage(freeform, parsedResponse.parsed, metrics);
      await sendRawHtmlMessages(api, chatId, `${meta}\n\n${rendered}`, replyToMessageId);
      logInfo('llm.analysis.compare_complete', {
        chatId,
        entryId,
        threadId,
        replyToMessageId,
        provider: llm.providerName,
        model: llm.modelName,
        elapsedSec: elapsed,
        outputChars: freeform.length,
        parsedJson: parsedResponse.parsedJson,
        wantsAudioReply: parsedResponse.wantsAudioReply,
        metricsExtracted: Object.keys(metrics).length,
        thoughtRecord: !!parsedResponse.parsed?.thought_record,
        closingQuestion: !!parsedResponse.parsed?.closing_question,
        inputTokens: result.usage?.inputTokens,
        outputTokens: result.usage?.outputTokens,
        costUsd: result.usage?.costUsd?.toFixed(5),
      });

      if (parsedResponse.wantsAudioReply && !audioSent) {
        await sendAudioReply(api, chatId, freeform, replyToMessageId).catch(async (err) => {
          logError('tts.reply.failed', err, { chatId, entryId, threadId, replyToMessageId });
          await sendRawHtmlMessages(api, chatId, t().audioReplyUnavailable, replyToMessageId).catch(() => {});
        });
        audioSent = true;
      }
    } else {
      const errMsg = settled.reason instanceof Error ? settled.reason.message : String(settled.reason);
      logError('llm.analysis.compare_failed', settled.reason, {
        chatId,
        entryId,
        threadId,
        replyToMessageId,
        provider: provider.providerName,
        model: provider.modelName,
      });
      await sendRawHtmlMessages(api, chatId, `<blockquote>${label}</blockquote>\n\nError: ${errMsg}`, replyToMessageId);
    }
  }

  return firstMetrics;
}
