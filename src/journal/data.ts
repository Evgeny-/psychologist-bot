import type Database from 'better-sqlite3';
import { Queries, type AnalysisRow, type EntryRow, type MetricsRow } from '../db/queries.js';
import { MEMORY_MAX_LENGTH } from '../prompts/memory.js';
import { ORBIT_THEMES } from '../prompts/orbits.js';
import { formatDateLocal, todayLocal } from '../utils/date.js';
import { buildAnalysisSystemPrompt, buildUserPromptWithContext } from '../services/analysis.js';
import { buildThreadPrompt } from '../services/chat.js';
import { decodeEntryVector, EMBEDDING_MODEL } from '../services/similarity.js';
import { Vocabulary } from './vocabulary.js';

export const METRICS = ['mood', 'productivity', 'routine', 'anxiety', 'stress'] as const;
export type MetricKey = (typeof METRICS)[number];

export interface EntryFilter {
  from: string;
  to: string;
  source: 'all' | 'archive' | 'live';
  format: 'all' | 'voice' | 'text';
  moodOp: 'any' | 'gt' | 'gte' | 'eq' | 'lte' | 'lt';
  moodValue: number | null;
  topic: string;
  emotion: string;
  gratitude: 'any' | 'with' | 'without';
}

type SummaryKind = 'daily' | 'weekly' | 'monthly';
type SourceEntry = EntryRow & { source: string };
type EntryPreview = Pick<EntryRow, 'id' | 'date' | 'type' | 'local_time' | 'duration_seconds'> & {
  source: string;
  excerpt: string;
  mood: number | null;
};

const PAGE_SIZE = 25;
const MOOD = '(SELECT AVG(m.mood) FROM metrics m WHERE m.entry_id = e.id)';
const ENTRY_FIELDS = `e.id, e.date, e.type, e.source, e.local_time, e.duration_seconds, ${MOOD} AS mood`;
const jsonItems = (column: string) => `json_each(CASE WHEN json_valid(${column}) THEN ${column} ELSE '[]' END)`;
const savedLabel = (column: string, value: string) => `EXISTS (
  SELECT 1 FROM analyses a JOIN ${jsonItems(column)} j ON j.type = 'text'
  WHERE a.entry_id = e.id AND journal_label(j.value) = journal_label(${value})
)`;
const FILTER = `e.date BETWEEN @from AND @to
  AND (@source = 'all' OR e.source = @source)
  AND (@format = 'all' OR @format = CASE WHEN instr(e.type, 'voice') > 0 THEN 'voice' ELSE 'text' END)
  AND CASE @moodOp
    WHEN 'gt' THEN ${MOOD} > @moodValue
    WHEN 'gte' THEN ${MOOD} >= @moodValue
    WHEN 'eq' THEN ${MOOD} = @moodValue
    WHEN 'lte' THEN ${MOOD} <= @moodValue
    WHEN 'lt' THEN ${MOOD} < @moodValue
    ELSE 1 END
  AND (@topic = '' OR ${savedLabel('a.topics_json', '@topic')})
  AND (@emotion = '' OR ${savedLabel('a.emotions_json', '@emotion')})
  AND (@gratitude = 'any' OR EXISTS (
    SELECT 1 FROM analyses a WHERE a.entry_id = e.id AND
      (a.gratitude_count > 0 OR EXISTS (SELECT 1 FROM ${jsonItems('a.gratitude_json')} j WHERE j.type = 'text'))
  ) = (@gratitude = 'with'))`;
const ORDER = "e.date DESC, COALESCE(e.local_time, '') DESC, e.id DESC";
const BODY = "COALESCE(NULLIF(TRIM(e.transcript), ''), NULLIF(TRIM(e.raw_text), ''), '')";

function normalise(text: string) {
  return text.toLowerCase().replace(/ё/g, 'е');
}

function searchInput(text: string) {
  return [...new Set(normalise(text).match(/[\p{L}\p{M}\p{N}]+/gu) ?? [])]
    .slice(0, 25).map(word => `"${word}"`).join(' AND ');
}

function textMatchesClause() {
  return `FROM journal_fts
    JOIN entries e ON e.id = journal_fts.entry_id
    WHERE journal_fts MATCH @query AND ${FILTER}`;
}

function previewPage<T>(rows: T[], offset: number) {
  return { rows: rows.slice(0, PAGE_SIZE), next: rows.length > PAGE_SIZE ? offset + PAGE_SIZE : null };
}

function decode(value: string | null): unknown {
  if (!value) return null;
  try {
    return JSON.parse(value) as unknown;
  } catch {
    return null;
  }
}

function strings(value: unknown): string[] {
  return Array.isArray(value) ? value.filter((item): item is string => typeof item === 'string' && !!item.trim()) : [];
}

function record(value: unknown): Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value) ? value as Record<string, unknown> : {};
}

function text(value: unknown): string {
  return typeof value === 'string' ? value.trim() : '';
}

function savedReflection(row: AnalysisRow) {
  const rawDistortions = decode(row.distortions_json);
  const distortions = Array.isArray(rawDistortions) ? rawDistortions.map(item => {
    const itemFields = record(item);
    return { type: text(itemFields.type), quote: text(itemFields.quote), reframe: text(itemFields.reframe) };
  }).filter(item => item.type || item.quote || item.reframe) : [];
  const themes = new Set(strings(decode(row.orbit_themes_json)));
  const thought = record(decode(row.thought_record_json));
  const alternative = record(decode(row.say_instead_json));
  return {
    text: row.analysis_text,
    provider: row.llm_provider,
    model: row.llm_model,
    details: {
      sentiment: row.sentiment,
      emotions: strings(decode(row.emotions_json)),
      triggers: strings(decode(row.triggers_json)),
      wins: strings(decode(row.wins_json)),
      gratitude: strings(decode(row.gratitude_json)),
      gratitudeCount: row.gratitude_count ?? 0,
      topics: strings(decode(row.topics_json)),
      actions: strings(decode(row.action_items_json)),
      recurringThemes: ORBIT_THEMES.filter(theme => themes.has(theme.key)).map(theme => theme.label),
      distortions,
      thought: {
        text: text(thought.thought), distortion: text(thought.distortion),
        evidenceFor: strings(thought.evidence_for), evidenceAgainst: strings(thought.evidence_against),
        alternative: text(thought.alternative), question: text(thought.belief_question),
      },
      sayInstead: { quote: text(alternative.quote), text: text(alternative.say) },
      question: row.closing_question,
    },
  };
}

/** A read-only connection to the bot database. The text index lives in SQLite's temporary schema. */
export class JournalData {
  readonly vocabulary: Vocabulary;
  private queries: Queries;
  private searchVersion?: number;

  constructor(private db: Database.Database) {
    this.queries = new Queries(db);
    this.vocabulary = new Vocabulary(db, BODY);
    this.db.function('journal_label', { deterministic: true }, value =>
      typeof value === 'string' ? normalise(value.trim().normalize('NFC')) : null);
  }

  overview() {
    const archive = this.db.prepare('SELECT MIN(date) AS first, MAX(date) AS last FROM entries').get();
    const firstMetric = this.db.prepare(`
      SELECT MIN(date) AS date FROM metrics WHERE COALESCE(${METRICS.join(',')}) IS NOT NULL
    `).get() as { date: string | null };
    return { archive, firstMetric: firstMetric.date, today: todayLocal() };
  }

  activity(year: number) {
    return this.db.prepare(`
      SELECT date, COUNT(*) AS count FROM entries WHERE date BETWEEN ? AND ? GROUP BY date ORDER BY date
    `).all(`${year}-01-01`, `${year}-12-31`);
  }

  entries(filter: EntryFilter, offset: number) {
    const rows = this.db.prepare(`
      SELECT ${ENTRY_FIELDS}, SUBSTR(${BODY}, 1, 360) AS excerpt
      FROM entries e WHERE ${FILTER} ORDER BY ${ORDER} LIMIT @limit OFFSET @offset
    `).all({ ...filter, limit: PAGE_SIZE + 1, offset }) as EntryPreview[];
    return previewPage(rows, offset);
  }

  filterOptions() {
    const labels = (column: string) => this.db.prepare(`
      SELECT MIN(TRIM(j.value)) FROM analyses a JOIN ${jsonItems(column)} j ON j.type = 'text'
      WHERE TRIM(j.value) <> '' GROUP BY journal_label(j.value)
      ORDER BY COUNT(DISTINCT a.entry_id) DESC, MIN(j.value) LIMIT 500
    `).pluck().all() as string[];
    return { topics: labels('a.topics_json'), emotions: labels('a.emotions_json') };
  }

  entry(id: number) {
    const row = this.queries.getEntryById(id) as SourceEntry | undefined;
    if (!row) return null;
    const reflections = this.queries.getAnalysesByEntryIds([id]);
    const history = this.threadFor(row).slice(1);
    const copiedReflection = history[0]?.role === 'assistant' && reflections.some(item => item.analysis_text === history[0].content);
    const thread = copiedReflection ? history.slice(1) : history;
    const metrics = this.db.prepare('SELECT * FROM metrics WHERE entry_id = ? ORDER BY id').all(id) as MetricsRow[];
    return {
      id, date: row.date, type: row.type, source: row.source, time: row.local_time,
      duration: row.duration_seconds, text: row.transcript?.trim() || row.raw_text?.trim() || '',
      reflections: reflections.map(savedReflection),
      credits: this.db.prepare('SELECT text FROM credits WHERE entry_id = ? ORDER BY id').pluck().all(id) as string[],
      conversation: thread.map(({ id, role, content, created_at, llm_provider, llm_model }) => ({
        id, role, text: content, createdAt: created_at, provider: llm_provider, model: llm_model,
      })),
      metrics: metrics.map(metric => Object.fromEntries(METRICS.map(key => [key, metric[key]]))),
    };
  }

  async modelContext(id: number, replyId: number | null) {
    const entry = this.queries.getEntryById(id) as SourceEntry | undefined;
    if (!entry) return null;
    if (replyId !== null) {
      const thread = this.threadFor(entry);
      const index = thread.findIndex(row => row.id === replyId && row.role === 'user');
      if (index <= 0) return null;
      const message = thread[index];
      const time = new Date(message.created_at.replace(' ', 'T') + 'Z');
      const referenceDate = Number.isFinite(time.getTime()) ? formatDateLocal(time) : entry.date;
      const request = buildThreadPrompt(thread.slice(0, index), message.content, referenceDate, this.queries);
      const reply = thread[index + 1];
      const responses = reply?.role === 'assistant' ? [
        { text: reply.content, provider: reply.llm_provider, model: reply.llm_model },
      ] : [];
      return { ...request, responses };
    }

    const text = entry.transcript || entry.raw_text;
    if (!text?.trim()) return null;
    const embedding = this.db.prepare('SELECT vector FROM entry_embeddings WHERE entry_id = ? AND model = ?')
      .get(id, EMBEDDING_MODEL) as { vector: Buffer } | undefined;
    const vector = embedding ? decodeEntryVector(embedding.vector) : null;
    const systemPrompt = buildAnalysisSystemPrompt(entry.date, this.queries);
    const contextualText = await buildUserPromptWithContext(text, entry.date, id, vector, this.queries);
    const responses = this.queries.getAnalysesByEntryIds([id]).map(savedReflection);
    return { systemPrompt, messages: [{ role: 'user', content: contextualText }], responses };
  }

  private threadFor(entry: SourceEntry) {
    if (entry.source === 'archive') return [];
    const text = entry.transcript?.trim() || entry.raw_text?.trim();
    if (!text) return [];
    // The discussion ID is the primary key. Some older rows use the channel post ID.
    // The opening message confirms that the thread belongs to this entry.
    for (const id of new Set([entry.telegram_message_id, entry.channel_post_id])) {
      if (!id) continue;
      const rows = this.queries.getThreadMessages(id);
      if (rows[0]?.role === 'user' && rows[0].content.trim() === text) return rows;
    }
    return [];
  }

  dailyMetrics(from: string, to: string) {
    return this.db.prepare(`
      SELECT date, ${METRICS.map(key => `AVG(${key}) AS ${key}`).join(', ')}
      FROM metrics WHERE date BETWEEN ? AND ? AND COALESCE(${METRICS.join(',')}) IS NOT NULL
      GROUP BY date ORDER BY date
    `).all(from, to);
  }

  summaries(kind: SummaryKind, offset: number) {
    if (kind === 'daily') {
      return previewPage(this.db.prepare(`
        SELECT date AS id, date AS start, date AS end, SUBSTR(summary, 1, 320) AS excerpt
        FROM daily_memory ORDER BY date DESC LIMIT ? OFFSET ?
      `).all(PAGE_SIZE + 1, offset), offset);
    }
    return previewPage(this.db.prepare(`
      SELECT id, period_start AS start, period_end AS end, SUBSTR(report_text, 1, 320) AS excerpt, type
      FROM reports WHERE type IN (?, ?) ORDER BY period_end DESC, id DESC LIMIT ? OFFSET ?
    `).all(kind, `test_${kind}`, PAGE_SIZE + 1, offset), offset);
  }

  summary(kind: SummaryKind, id: string | number) {
    if (kind === 'daily') {
      return this.db.prepare(`
        SELECT date AS start, date AS end, summary AS text, source_entry_id AS entryId
        FROM daily_memory WHERE date = ?
      `).get(id);
    }
    return this.db.prepare(`
      SELECT period_start AS start, period_end AS end, report_text AS text, type, created_at AS savedAt
      FROM reports WHERE id = ? AND type IN (?, ?)
    `).get(id, kind, `test_${kind}`);
  }

  memory() {
    return {
      longTerm: this.queries.getMemoryRevision(),
      history: this.queries.getMemoryHistory(),
      maxLength: MEMORY_MAX_LENGTH,
      recent: this.db.prepare('SELECT date, summary FROM daily_memory ORDER BY date DESC LIMIT 1').get() ?? null,
    };
  }

  pastMemory(revision: number) {
    return this.queries.getPastMemory(revision);
  }

  search(filter: EntryFilter, rawQuery: string, offset: number) {
    if (!rawQuery) {
      const { total } = this.db.prepare(`SELECT COUNT(*) AS total FROM entries e WHERE ${FILTER}`).get(filter) as { total: number };
      return { ...this.entries(filter, offset), total };
    }
    const query = searchInput(rawQuery);
    if (!query) return { rows: [], total: 0, next: null };
    this.refreshTextIndex();
    const params = { ...filter, query, offset, limit: PAGE_SIZE + 1 };
    const clause = textMatchesClause();
    const rows = this.db.prepare(`
      WITH matches AS MATERIALIZED (
        SELECT entry_id, passage, excerpt, rank FROM (
          SELECT e.id AS entry_id, journal_fts.passage, journal_fts.content AS excerpt,
            bm25(journal_fts) * CASE WHEN journal_fts.passage = 'entry' THEN 1.15 ELSE 1.0 END AS rank
          ${clause}
        )
      ), best AS (
        SELECT *, ROW_NUMBER() OVER (PARTITION BY entry_id ORDER BY rank, passage) AS position FROM matches
      )
      SELECT ${ENTRY_FIELDS}, best.passage, best.excerpt
      FROM best JOIN entries e ON e.id = best.entry_id WHERE best.position = 1
      ORDER BY best.rank, ${ORDER} LIMIT @limit OFFSET @offset
    `).all(params) as (EntryPreview & { passage: 'entry' | 'reflection' })[];
    const { total } = this.db.prepare(`SELECT COUNT(DISTINCT e.id) AS total ${clause}`).get(params) as { total: number };
    return {
      ...previewPage(rows.map(row => ({ ...row, excerpt: matchExcerpt(row.excerpt, rawQuery) })), offset),
      total,
    };
  }

  textMatchIds(filter: EntryFilter, rawQuery: string): Set<number> {
    const query = searchInput(rawQuery);
    if (!query) return new Set();
    this.refreshTextIndex();
    const rows = this.db.prepare(`SELECT DISTINCT e.id ${textMatchesClause()}`)
      .all({ ...filter, query }) as { id: number }[];
    return new Set(rows.map(row => row.id));
  }

  embeddings(filter: EntryFilter, model: string) {
    return this.db.prepare(`
      SELECT ${ENTRY_FIELDS}, SUBSTR(${BODY}, 1, 360) AS excerpt, ee.vector
      FROM entry_embeddings ee JOIN entries e ON e.id = ee.entry_id
      WHERE ee.model = @model AND ${FILTER}
    `).all({ ...filter, model }) as (EntryPreview & { vector: Buffer })[];
  }

  private refreshTextIndex() {
    const version = this.db.pragma('data_version', { simple: true }) as number;
    if (this.searchVersion === version) return;
    if (this.searchVersion === undefined) {
      this.db.pragma('temp_store = MEMORY');
      this.db.exec(`CREATE VIRTUAL TABLE IF NOT EXISTS temp.journal_fts USING fts5(
        entry_id UNINDEXED, passage UNINDEXED, content UNINDEXED, normalised, tokenize = 'unicode61'
      )`);
    }
    const rebuild = this.db.transaction(() => {
      this.db.exec('DELETE FROM temp.journal_fts');
      const rows = this.db.prepare(`
        SELECT e.id AS id, 'entry' AS passage, ${BODY} AS content FROM entries e
        UNION ALL
        SELECT entry_id, 'reflection', analysis_text FROM analyses
      `).all() as { id: number; passage: string; content: string }[];
      const insert = this.db.prepare('INSERT INTO temp.journal_fts VALUES (?, ?, ?, ?)');
      for (const row of rows) {
        if (row.content.trim()) insert.run(row.id, row.passage, row.content, normalise(row.content));
      }
    });
    rebuild();
    this.searchVersion = version;
  }
}

function matchExcerpt(text: string, query: string) {
  const words = normalise(query).match(/[\p{L}\p{M}\p{N}]+/gu) ?? [];
  const comparable = normalise(text);
  const begin = Math.min(...words.map(word => comparable.indexOf(word)).filter(index => index >= 0));
  const start = Number.isFinite(begin) ? Math.max(0, begin - 45) : 0;
  return (start > 0 ? '…' : '') + text.slice(start, start + 310) + (text.length > start + 310 ? '…' : '');
}
