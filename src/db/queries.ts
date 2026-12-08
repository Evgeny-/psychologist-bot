import type Database from 'better-sqlite3';

export interface EntryRow {
  id: number;
  telegram_message_id: number;
  channel_post_id: number | null;
  date: string;
  type: string;
  raw_text: string | null;
  transcript: string | null;
  duration_seconds: number | null;
  local_time: string | null;
  created_at: string;
}

export interface AnalysisRow {
  id: number;
  entry_id: number;
  analysis_text: string;
  sentiment: string | null;
  distortions_json: string | null;
  topics_json: string | null;
  action_items_json: string | null;
  emotions_json: string | null;
  triggers_json: string | null;
  wins_json: string | null;
  orbit_themes_json: string | null;
  closing_question: string | null;
  say_instead_json: string | null;
  gratitude_count: number | null;
  gratitude_json: string | null;
  thought_record_json: string | null;
  llm_provider: string | null;
  llm_model: string | null;
  created_at: string;
}

export interface MemoryRevision {
  revision: number;
  content: string;
  updatedAt: string | null;
}

const DAY_METRIC_FIELDS = ['mood', 'anxiety', 'stress', 'productivity', 'routine'] as const;

export interface MetricsRow {
  id: number;
  entry_id: number | null;
  date: string;
  mood: number | null;
  anxiety: number | null;
  stress: number | null;
  productivity: number | null;
  routine: number | null;
  custom_json: string | null;
  created_at: string;
}

export interface ReportRow {
  id: number;
  type: string;
  period_start: string;
  period_end: string;
  report_text: string;
  llm_provider: string | null;
  llm_model: string | null;
  created_at: string;
}

export interface ThreadMessageRow {
  id: number;
  thread_id: number;
  role: 'user' | 'assistant';
  content: string;
  llm_provider: string | null;
  llm_model: string | null;
  created_at: string;
}

export interface DailyMemoryRow {
  date: string;
  summary: string;
  source_entry_id: number | null;
  llm_provider: string | null;
  llm_model: string | null;
  created_at: string;
  updated_at: string;
}

export interface ExperimentRow {
  id: number;
  text: string;
  success_criterion: string | null;
  target_count: number | null;
  progress_count: number;
  status: 'active' | 'done' | 'skipped';
  start_date: string;
  end_date: string | null;
  result_note: string | null;
  created_at: string;
}


export interface EntryEmbeddingRow {
  entry_id: number;
  model: string;
  vector: Buffer;
}

interface MorningQuestionsDbRow {
  id: number;
  date: string;
  theme_id: string;
  question_ids: string;
  channel_message_id: number | null;
  created_at: string;
}

export interface MorningQuestionsRow extends Omit<MorningQuestionsDbRow, 'question_ids'> {
  question_ids: string[];
}

function parseMorningQuestionsRow(row: MorningQuestionsDbRow): MorningQuestionsRow {
  let ids: string[] = [];
  try {
    const parsed = JSON.parse(row.question_ids);
    if (Array.isArray(parsed)) ids = parsed.filter((x): x is string => typeof x === 'string');
  } catch { /* a broken row just stops counting towards rotation */ }
  return { ...row, question_ids: ids };
}

export class Queries {
  constructor(private db: Database.Database) {}

  insertEntry(entry: {
    telegram_message_id: number;
    channel_post_id?: number;
    date: string;
    type: string;
    raw_text?: string;
    transcript?: string;
    duration_seconds?: number;
    local_time?: string;
  }): number {
    const stmt = this.db.prepare(`
      INSERT INTO entries (telegram_message_id, channel_post_id, date, type, raw_text, transcript, duration_seconds, local_time)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `);
    const result = stmt.run(
      entry.telegram_message_id,
      entry.channel_post_id ?? null,
      entry.date,
      entry.type,
      entry.raw_text ?? null,
      entry.transcript ?? null,
      entry.duration_seconds ?? null,
      entry.local_time ?? null,
    );
    return result.lastInsertRowid as number;
  }

  updateEntryTranscript(id: number, transcript: string): void {
    this.db.prepare('UPDATE entries SET transcript = ? WHERE id = ?').run(transcript, id);
  }

  insertAnalysis(analysis: {
    entry_id: number;
    analysis_text: string;
    sentiment?: string;
    distortions_json?: string;
    topics_json?: string;
    action_items_json?: string;
    emotions_json?: string;
    triggers_json?: string;
    wins_json?: string;
    orbit_themes_json?: string;
    closing_question?: string;
    say_instead_json?: string;
    gratitude_count?: number;
    gratitude_json?: string;
    thought_record_json?: string;
    llm_provider?: string;
    llm_model?: string;
  }): number {
    const stmt = this.db.prepare(`
      INSERT INTO analyses (entry_id, analysis_text, sentiment, distortions_json, topics_json, action_items_json,
        emotions_json, triggers_json, wins_json, orbit_themes_json, closing_question, say_instead_json,
        gratitude_count, gratitude_json, thought_record_json, llm_provider, llm_model)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    const result = stmt.run(
      analysis.entry_id,
      analysis.analysis_text,
      analysis.sentiment ?? null,
      analysis.distortions_json ?? null,
      analysis.topics_json ?? null,
      analysis.action_items_json ?? null,
      analysis.emotions_json ?? null,
      analysis.triggers_json ?? null,
      analysis.wins_json ?? null,
      analysis.orbit_themes_json ?? null,
      analysis.closing_question ?? null,
      analysis.say_instead_json ?? null,
      analysis.gratitude_count ?? 0,
      analysis.gratitude_json ?? null,
      analysis.thought_record_json ?? null,
      analysis.llm_provider ?? null,
      analysis.llm_model ?? null,
    );
    return result.lastInsertRowid as number;
  }

  insertMetrics(metrics: {
    entry_id?: number;
    date: string;
    mood?: number;
    anxiety?: number;
    stress?: number;
    productivity?: number;
    routine?: number;
    custom_json?: string;
  }): number {
    // The latest rating of a metric for a day replaces any earlier one for that day, field by field.
    // Averaging used to blend a number the model inferred from a passing remark (mood 7 at 19:35)
    // with the one he then named himself (6 at 19:43). Only the metrics present in the new row are
    // cleared from earlier rows; a row left with no ratings at all is removed.
    const overridden = DAY_METRIC_FIELDS.filter(key => metrics[key] !== undefined && metrics[key] !== null);
    const insert = this.db.prepare(`
      INSERT INTO metrics (entry_id, date, mood, anxiety, stress, productivity, routine, custom_json)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `);
    const run = this.db.transaction(() => {
      if (overridden.length > 0) {
        this.db.prepare(
          `UPDATE metrics SET ${overridden.map(key => `${key} = NULL`).join(', ')} WHERE date = ?`
        ).run(metrics.date);
        this.db.prepare(`
          DELETE FROM metrics WHERE date = ?
            AND COALESCE(mood, anxiety, stress, productivity, routine) IS NULL
            AND custom_json IS NULL
        `).run(metrics.date);
      }
      return insert.run(
        metrics.entry_id ?? null,
        metrics.date,
        metrics.mood ?? null,
        metrics.anxiety ?? null,
        metrics.stress ?? null,
        metrics.productivity ?? null,
        metrics.routine ?? null,
        metrics.custom_json ?? null,
      );
    });
    return run().lastInsertRowid as number;
  }

  insertReport(report: {
    type: string;
    period_start: string;
    period_end: string;
    report_text: string;
    llm_provider?: string;
    llm_model?: string;
  }): number {
    const stmt = this.db.prepare(`
      INSERT INTO reports (type, period_start, period_end, report_text, llm_provider, llm_model)
      VALUES (?, ?, ?, ?, ?, ?)
    `);
    const result = stmt.run(
      report.type,
      report.period_start,
      report.period_end,
      report.report_text,
      report.llm_provider ?? null,
      report.llm_model ?? null,
    );
    return result.lastInsertRowid as number;
  }

  getEntriesByDateRange(start: string, end: string): EntryRow[] {
    return this.db.prepare(
      'SELECT * FROM entries WHERE date >= ? AND date <= ? ORDER BY created_at ASC'
    ).all(start, end) as EntryRow[];
  }

  getEntryById(id: number): EntryRow | undefined {
    return this.db.prepare('SELECT * FROM entries WHERE id = ?').get(id) as EntryRow | undefined;
  }

  getAnalysesByEntryIds(entryIds: number[]): AnalysisRow[] {
    if (entryIds.length === 0) return [];
    const placeholders = entryIds.map(() => '?').join(',');
    return this.db.prepare(
      `SELECT * FROM analyses WHERE entry_id IN (${placeholders}) ORDER BY created_at ASC`
    ).all(...entryIds) as AnalysisRow[];
  }

  getMetricsByDateRange(start: string, end: string): MetricsRow[] {
    return this.db.prepare(
      'SELECT * FROM metrics WHERE date >= ? AND date <= ? ORDER BY date ASC'
    ).all(start, end) as MetricsRow[];
  }

  getLastEntryDate(): string | null {
    const row = this.db.prepare(
      'SELECT date FROM entries ORDER BY created_at DESC LIMIT 1'
    ).get() as { date: string } | undefined;
    return row?.date ?? null;
  }

  /**
   * Was the day closed out, rather than merely written in?
   *
   * The reminder used to skip any day that had an entry at all, which silenced it on exactly the
   * days it was needed: a morning entry marked the day as done, and the evening — where the
   * metrics and the day's summing-up actually come from — was never asked for. Only 10 of 188
   * metric rows come from before 14:00, so a morning entry is not a substitute for an evening one.
   */
  hasEntryForDateFromHour(date: string, fromHour: number): boolean {
    const row = this.db.prepare(
      "SELECT 1 FROM entries WHERE date = ? AND CAST(substr(COALESCE(local_time, '12:00'), 1, 2) AS INTEGER) >= ? LIMIT 1"
    ).get(date, fromHour);
    return !!row;
  }

  hasEntryForDate(date: string): boolean {
    const row = this.db.prepare(
      'SELECT 1 FROM entries WHERE date = ? LIMIT 1'
    ).get(date);
    return !!row;
  }

  hasMetricsForDate(date: string): boolean {
    const row = this.db.prepare(
      'SELECT 1 FROM metrics WHERE date = ? LIMIT 1'
    ).get(date);
    return !!row;
  }

  insertThreadMessage(msg: {
    thread_id: number;
    role: 'user' | 'assistant';
    content: string;
    llm_provider?: string;
    llm_model?: string;
  }): number {
    const stmt = this.db.prepare(`
      INSERT INTO thread_messages (thread_id, role, content, llm_provider, llm_model)
      VALUES (?, ?, ?, ?, ?)
    `);
    const result = stmt.run(
      msg.thread_id,
      msg.role,
      msg.content,
      msg.llm_provider ?? null,
      msg.llm_model ?? null,
    );
    return result.lastInsertRowid as number;
  }

  getThreadMessages(threadId: number): ThreadMessageRow[] {
    return this.db.prepare(
      // id, not created_at: created_at has one-second resolution, and an entry and its reply
      // often land in the same second.
      'SELECT * FROM thread_messages WHERE thread_id = ? ORDER BY id ASC'
    ).all(threadId) as ThreadMessageRow[];
  }

  getAllThreadMessages(threadIds: number[]): Map<number, ThreadMessageRow[]> {
    if (threadIds.length === 0) return new Map();
    const placeholders = threadIds.map(() => '?').join(',');
    const rows = this.db.prepare(`
      SELECT * FROM thread_messages
      WHERE thread_id IN (${placeholders})
      ORDER BY created_at ASC
    `).all(...threadIds) as ThreadMessageRow[];

    const map = new Map<number, ThreadMessageRow[]>();
    for (const row of rows) {
      const existing = map.get(row.thread_id);
      if (existing) {
        existing.push(row);
      } else {
        map.set(row.thread_id, [row]);
      }
    }
    return map;
  }

  getEarlierEntriesForDate(date: string, excludeEntryId: number): Array<{ transcript: string | null; raw_text: string | null; analysis_text: string | null }> {
    return this.db.prepare(`
      SELECT e.transcript, e.raw_text,
        (SELECT a.analysis_text FROM analyses a WHERE a.entry_id = e.id ORDER BY a.created_at ASC LIMIT 1) as analysis_text
      FROM entries e
      WHERE e.date = ? AND e.id < ?
      ORDER BY e.created_at ASC
    `).all(date, excludeEntryId) as Array<{ transcript: string | null; raw_text: string | null; analysis_text: string | null }>;
  }

  getReportsByDateRange(type: string, start: string, end: string): ReportRow[] {
    return this.db.prepare(
      'SELECT * FROM reports WHERE type = ? AND period_start >= ? AND period_end <= ? ORDER BY period_start ASC'
    ).all(type, start, end) as ReportRow[];
  }

  /** Count consecutive days with entries ending at `today` */
  getStreak(today?: string): number {
    const rows = this.db.prepare(
      'SELECT DISTINCT date FROM entries ORDER BY date DESC'
    ).all() as { date: string }[];

    if (rows.length === 0) return 0;

    let streak = 0;
    const startDate = today ? new Date(today + 'T00:00:00') : new Date(rows[0].date + 'T00:00:00');
    const dateSet = new Set(rows.map((r) => r.date));

    for (let i = 0; i < 365; i++) {
      const d = new Date(startDate);
      d.setDate(d.getDate() - i);
      const ds = d.toISOString().split('T')[0];
      if (dateSet.has(ds)) {
        streak++;
      } else {
        break;
      }
    }
    return streak;
  }

  /** Get all entries with their metrics for CSV export */
  getExportData(start?: string, end?: string): Array<{
    date: string;
    local_time: string | null;
    type: string;
    text: string | null;
    mood: number | null;
    anxiety: number | null;
    stress: number | null;
    productivity: number | null;
    routine: number | null;
  }> {
    let sql = `
      SELECT e.date, e.local_time, e.type,
        COALESCE(e.transcript, e.raw_text) as text,
        m.mood, m.anxiety, m.stress, m.productivity, m.routine
      FROM entries e
      LEFT JOIN metrics m ON m.entry_id = e.id
    `;
    const params: string[] = [];
    if (start && end) {
      sql += ' WHERE e.date >= ? AND e.date <= ?';
      params.push(start, end);
    }
    sql += ' ORDER BY e.date ASC, e.created_at ASC';
    return this.db.prepare(sql).all(...params) as Array<{
      date: string; local_time: string | null; type: string; text: string | null;
      mood: number | null; anxiety: number | null; stress: number | null; productivity: number | null; routine: number | null;
    }>;
  }

  getMemoryRevision(): MemoryRevision {
    const row = this.db.prepare('SELECT revision, content, updated_at AS updatedAt FROM memory WHERE id = 1').get() as
      MemoryRevision | undefined;
    return row ?? { revision: 0, content: '', updatedAt: null };
  }

  getMemory(): string {
    return this.getMemoryRevision().content;
  }

  setMemory(content: string, expectedRevision?: number): boolean {
    const update = this.db.transaction(() => {
      const current = this.getMemoryRevision();
      if (expectedRevision !== undefined && current.revision !== expectedRevision) return false;
      if (content === current.content) return true;
      this.db.prepare(`
        INSERT INTO memory_history (revision, content, updated_at) VALUES (?, ?, ?)
      `).run(current.revision, current.content, current.updatedAt);
      this.db.prepare(`
        UPDATE memory SET content = ?, updated_at = datetime('now'), revision = revision + 1 WHERE id = 1
      `).run(content);
      return true;
    });
    return update.immediate();
  }

  getMemoryHistory(): Omit<MemoryRevision, 'content'>[] {
    return this.db.prepare(`
      SELECT revision, updated_at AS updatedAt FROM memory_history ORDER BY revision DESC LIMIT 20
    `).all() as Omit<MemoryRevision, 'content'>[];
  }

  getPastMemory(revision: number): MemoryRevision | undefined {
    return this.db.prepare(`
      SELECT revision, content, updated_at AS updatedAt FROM memory_history WHERE revision = ?
    `).get(revision) as MemoryRevision | undefined;
  }

  getDailyMemoryByDateRange(start: string, end: string): DailyMemoryRow[] {
    return this.db.prepare(
      'SELECT * FROM daily_memory WHERE date >= ? AND date <= ? ORDER BY date ASC'
    ).all(start, end) as DailyMemoryRow[];
  }

  upsertDailyMemory(memory: {
    date: string;
    summary: string;
    source_entry_id?: number;
    llm_provider?: string;
    llm_model?: string;
  }): void {
    this.db.prepare(`
      INSERT INTO daily_memory (date, summary, source_entry_id, llm_provider, llm_model)
      VALUES (?, ?, ?, ?, ?)
      ON CONFLICT(date) DO UPDATE SET
        summary = excluded.summary,
        source_entry_id = excluded.source_entry_id,
        llm_provider = excluded.llm_provider,
        llm_model = excluded.llm_model,
        updated_at = datetime('now')
    `).run(
      memory.date,
      memory.summary,
      memory.source_entry_id ?? null,
      memory.llm_provider ?? null,
      memory.llm_model ?? null,
    );
  }

  // --- Experiments (retired format, kept read-only for history) ---
  // Weekly behavioural experiments were replaced in August 2026 by the daily contract and the
  // weekly slot (over four months the format produced one counted rep out of twenty
  // opportunities), and those were retired in turn in September 2026 in favour of the weekly
  // letter. Only the two calls needed to retire a still-open experiment remain.

  getActiveExperiment(): ExperimentRow | null {
    const row = this.db.prepare(
      "SELECT * FROM experiments WHERE status = 'active' ORDER BY start_date DESC, id DESC LIMIT 1"
    ).get() as ExperimentRow | undefined;
    return row ?? null;
  }

  closeExperiment(id: number, close: {
    status: 'done' | 'skipped';
    result_note?: string;
    end_date: string;
  }): void {
    this.db.prepare(
      'UPDATE experiments SET status = ?, result_note = ?, end_date = ? WHERE id = ?'
    ).run(close.status, close.result_note ?? null, close.end_date, id);
  }

  // --- Credits: externally sourced evidence that the work landed ---

  insertCredit(credit: { entry_id?: number; date: string; text: string }): number {
    const result = this.db.prepare('INSERT INTO credits (entry_id, date, text) VALUES (?, ?, ?)')
      .run(credit.entry_id ?? null, credit.date, credit.text);
    return result.lastInsertRowid as number;
  }

  getCreditsByDateRange(start: string, end: string): Array<{ date: string; text: string }> {
    return this.db.prepare('SELECT date, text FROM credits WHERE date BETWEEN ? AND ? ORDER BY date ASC, id ASC')
      .all(start, end) as Array<{ date: string; text: string }>;
  }

  /**
   * Recent say-instead lines, so the prompt can avoid re-offering one.
   *
   * The same alternative sentence handed back every evening stops being a sentence and becomes
   * wallpaper — the exact failure the morning brief died of.
   */
  getRecentSayInstead(limit: number): Array<{ quote: string; say: string }> {
    const rows = this.db.prepare(`
      SELECT say_instead_json AS j FROM analyses
      WHERE say_instead_json IS NOT NULL AND say_instead_json != ''
        AND id IN (SELECT MIN(id) FROM analyses GROUP BY entry_id)
      ORDER BY id DESC LIMIT ?
    `).all(limit) as Array<{ j: string }>;
    const out: Array<{ quote: string; say: string }> = [];
    for (const r of rows) {
      try {
        const parsed = JSON.parse(r.j);
        if (parsed && typeof parsed.quote === 'string' && typeof parsed.say === 'string') {
          out.push({ quote: parsed.quote, say: parsed.say });
        }
      } catch { /* malformed row, skip */ }
    }
    return out;
  }

  /** Has any other entry of this day already carried a say-instead line? */
  hasSayInsteadForDate(date: string, excludeEntryId: number): boolean {
    const row = this.db.prepare(`
      SELECT 1 FROM analyses a JOIN entries e ON e.id = a.entry_id
      WHERE e.date = ? AND a.entry_id != ?
        AND a.say_instead_json IS NOT NULL AND a.say_instead_json != ''
      LIMIT 1
    `).get(date, excludeEntryId);
    return !!row;
  }

  /** Recently asked closing questions, so the next prompt can refuse to repeat them. */
  getRecentClosingQuestions(limit: number): string[] {
    const rows = this.db.prepare(`
      SELECT a.closing_question as q
      FROM analyses a
      WHERE a.closing_question IS NOT NULL AND a.closing_question != ''
        AND a.id IN (SELECT MIN(id) FROM analyses GROUP BY entry_id)
      ORDER BY a.id DESC LIMIT ?
    `).all(limit) as Array<{ q: string }>;
    return rows.map((r) => r.q);
  }

  // --- Morning questions: what was asked, for rotation and for that day's analysis ---

  insertMorningQuestions(row: {
    date: string;
    theme_id: string;
    question_ids: string[];
    channel_message_id?: number;
  }): number {
    const result = this.db.prepare(`
      INSERT INTO morning_questions (date, theme_id, question_ids, channel_message_id)
      VALUES (?, ?, ?, ?)
    `).run(row.date, row.theme_id, JSON.stringify(row.question_ids), row.channel_message_id ?? null);
    return result.lastInsertRowid as number;
  }

  /** Every morning set ever sent, oldest first. */
  getMorningQuestionHistory(): MorningQuestionsRow[] {
    return (this.db.prepare('SELECT * FROM morning_questions ORDER BY id ASC').all() as MorningQuestionsDbRow[])
      .map(parseMorningQuestionsRow);
  }

  /** The latest set sent on a date, if any. */
  getMorningQuestionsForDate(date: string): MorningQuestionsRow | undefined {
    const row = this.db.prepare(
      'SELECT * FROM morning_questions WHERE date = ? ORDER BY id DESC LIMIT 1'
    ).get(date) as MorningQuestionsDbRow | undefined;
    return row ? parseMorningQuestionsRow(row) : undefined;
  }

  // --- Vetoes: standing instructions about what never to raise again ---

  insertVeto(text: string): number {
    const result = this.db.prepare('INSERT INTO vetoes (text) VALUES (?)').run(text);
    return result.lastInsertRowid as number;
  }

  getVetoes(): Array<{ id: number; text: string }> {
    return this.db.prepare('SELECT id, text FROM vetoes ORDER BY id ASC').all() as Array<{ id: number; text: string }>;
  }

  deleteVeto(id: number): boolean {
    return this.db.prepare('DELETE FROM vetoes WHERE id = ?').run(id).changes > 0;
  }

  // --- Pattern statistics ---

  /**
   * All analyses that recorded distortions, for pattern counters.
   * One row per entry (the first-saved analysis): in compare mode every provider
   * inserts its own analyses row for the same entry, and counting all of them
   * would inflate pattern statistics ~2x.
   */
  getAnalysesWithDistortions(): Array<{ id: number; entry_id: number; distortions_json: string; created_at: string }> {
    return this.db.prepare(`
      SELECT a.id, a.entry_id, a.distortions_json,
        COALESCE(e.date, substr(a.created_at, 1, 10)) as created_at
      FROM analyses a
      LEFT JOIN entries e ON e.id = a.entry_id
      WHERE a.distortions_json IS NOT NULL AND a.distortions_json != ''
        AND a.id IN (SELECT MIN(id) FROM analyses GROUP BY entry_id)
      ORDER BY a.created_at ASC
    `).all() as Array<{ id: number; entry_id: number; distortions_json: string; created_at: string }>;
  }

  /**
   * Flattened action items from entries on a given date.
   * One analyses row per entry (first-saved) — in compare mode each provider stores
   * its own row, and flattening all of them duplicates the same intention.
   */
  getActionItemsForDate(date: string): string[] {
    const rows = this.db.prepare(`
      SELECT a.action_items_json
      FROM analyses a
      JOIN entries e ON e.id = a.entry_id
      WHERE e.date = ? AND a.action_items_json IS NOT NULL AND a.action_items_json != ''
        AND a.id IN (SELECT MIN(id) FROM analyses GROUP BY entry_id)
      ORDER BY a.created_at ASC
    `).all(date) as Array<{ action_items_json: string }>;

    const items: string[] = [];
    for (const row of rows) {
      try {
        const parsed = JSON.parse(row.action_items_json);
        if (Array.isArray(parsed)) {
          for (const item of parsed) {
            if (typeof item === 'string' && item.trim()) items.push(item.trim());
          }
        }
      } catch { /* skip malformed */ }
    }
    return items;
  }

  // --- Entry embeddings (semantic similarity) ---

  upsertEntryEmbedding(embedding: { entry_id: number; model: string; vector: Buffer }): void {
    this.db.prepare(`
      INSERT INTO entry_embeddings (entry_id, model, vector)
      VALUES (?, ?, ?)
      ON CONFLICT(entry_id) DO UPDATE SET
        model = excluded.model,
        vector = excluded.vector,
        created_at = datetime('now')
    `).run(embedding.entry_id, embedding.model, embedding.vector);
  }

  getAllEntryEmbeddings(): EntryEmbeddingRow[] {
    return this.db.prepare(
      'SELECT entry_id, model, vector FROM entry_embeddings'
    ).all() as EntryEmbeddingRow[];
  }

  getEntriesWithoutEmbeddings(limit: number): Array<{ id: number; date: string; text: string }> {
    return this.db.prepare(`
      SELECT e.id, e.date, COALESCE(e.transcript, e.raw_text) as text
      FROM entries e
      LEFT JOIN entry_embeddings ee ON ee.entry_id = e.id
      WHERE ee.entry_id IS NULL
        AND COALESCE(e.transcript, e.raw_text) IS NOT NULL
        AND TRIM(COALESCE(e.transcript, e.raw_text)) != ''
      ORDER BY e.id ASC
      LIMIT ?
    `).all(limit) as Array<{ id: number; date: string; text: string }>;
  }

  /** Date + text snippet for a set of entry ids (for similarity rendering). */
  getEntrySnippetsByIds(ids: number[]): Array<{ id: number; date: string; text: string | null }> {
    if (ids.length === 0) return [];
    const placeholders = ids.map(() => '?').join(',');
    return this.db.prepare(`
      SELECT id, date, COALESCE(transcript, raw_text) as text
      FROM entries WHERE id IN (${placeholders})
    `).all(...ids) as Array<{ id: number; date: string; text: string | null }>;
  }

  /** daily_memory summaries keyed by date, for the given dates. */
  getDailyMemorySummariesByDates(dates: string[]): Map<string, string> {
    const map = new Map<string, string>();
    if (dates.length === 0) return map;
    const placeholders = dates.map(() => '?').join(',');
    const rows = this.db.prepare(
      `SELECT date, summary FROM daily_memory WHERE date IN (${placeholders})`
    ).all(...dates) as Array<{ date: string; summary: string }>;
    for (const row of rows) map.set(row.date, row.summary);
    return map;
  }
}
