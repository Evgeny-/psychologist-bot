import Database from 'better-sqlite3';
import { readFileSync, readdirSync } from 'node:fs';
import { createServer, type IncomingMessage, type Server, type ServerResponse } from 'node:http';
import { translate } from '../../assets/journal/messages.js';
import { config } from '../config.js';
import { db, DB_PATH, queries } from '../db/index.js';
import type { Queries } from '../db/queries.js';
import { MEMORY_MAX_LENGTH } from '../prompts/memory.js';
import { computeEntryVector, EMBEDDING_MODEL, scoreEntryVector } from '../services/similarity.js';
import { logInfo, logWarn } from '../utils/logger.js';
import { createPendingTelegramAuth, createTelegramAuth, readCookie, type JournalAuth } from './auth.js';
import { JournalData, type EntryFilter } from './data.js';

const ASSET_DIR = new URL('../../assets/journal/', import.meta.url);
const TYPES: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.png': 'image/png',
  '.woff2': 'font/woff2',
};
const NO_DATA = 'Journal data is temporarily unavailable.';
const UNKNOWN = 'Not found.';
const DATE = /^\d{4}-\d{2}-\d{2}$/;

class HttpError extends Error {
  constructor(public status: number, message: string) { super(message); }
}

function isDate(value: string) {
  if (!DATE.test(value)) return false;
  const time = Date.parse(value);
  return Number.isFinite(time) && new Date(time).toISOString().slice(0, 10) === value;
}

function readDate(value: unknown, fallback: string) {
  if (value === undefined || value === null || value === '') return fallback;
  if (typeof value !== 'string' || !isDate(value)) throw new HttpError(400, 'Enter a valid calendar date.');
  return value;
}

function vocabularyMonth(value: unknown) {
  if (typeof value !== 'string' || !/^\d{4}-(0[1-9]|1[0-2])$/.test(value) ||
      Number(value.slice(0, 4)) < 1000 || Number(value.slice(0, 4)) > 9998) {
    throw new HttpError(400, 'Choose a valid month.');
  }
  return value;
}

function vocabularyRange(from: unknown, to: unknown): [string, string] {
  const range: [string, string] = [vocabularyMonth(from), vocabularyMonth(to)];
  if (range[0] > range[1]) throw new HttpError(400, 'The start month must precede the end month.');
  return range;
}

function entryFilter(input: Record<string, unknown>): EntryFilter {
  const from = readDate(input.from, '0001-01-01');
  const to = readDate(input.to, '9999-12-31');
  const source = input.source ?? 'all';
  const format = input.format ?? 'all';
  const moodOp = input.moodOp ?? 'any';
  const gratitude = input.gratitude ?? 'any';
  if (from > to) throw new HttpError(400, 'The start date must precede the end date.');
  if (source !== 'all' && source !== 'archive' && source !== 'live') throw new HttpError(400, 'Unknown entry source.');
  if (format !== 'all' && format !== 'voice' && format !== 'text') throw new HttpError(400, 'Unknown entry type.');
  if (moodOp !== 'any' && moodOp !== 'gt' && moodOp !== 'gte' && moodOp !== 'eq' && moodOp !== 'lt' && moodOp !== 'lte') {
    throw new HttpError(400, 'Unknown mood comparison.');
  }
  const rawMood = input.moodValue;
  const moodValue = moodOp === 'any' ? null :
    typeof rawMood === 'number' || typeof rawMood === 'string' && /^\d+(?:\.\d+)?$/.test(rawMood) ? Number(rawMood) : NaN;
  if (moodValue !== null && (!Number.isFinite(moodValue) || moodValue < 0 || moodValue > 10)) {
    throw new HttpError(400, 'Enter a mood score from 0 to 10.');
  }
  if (gratitude !== 'any' && gratitude !== 'with' && gratitude !== 'without') throw new HttpError(400, 'Unknown gratitude filter.');
  function label(value: unknown) {
    if (value === undefined) return '';
    if (typeof value !== 'string' || value.length > 200) throw new HttpError(400, 'Enter a topic or emotion of up to 200 characters.');
    return value.trim();
  }
  return { from, to, source, format, moodOp, moodValue, gratitude, topic: label(input.topic), emotion: label(input.emotion) };
}

function integer(value: unknown, fallback?: number) {
  if (value === undefined || value === null || value === '') {
    if (fallback !== undefined) return fallback;
    throw new HttpError(400, 'A number is required.');
  }
  if (!/^\d{1,9}$/.test(String(value))) throw new HttpError(400, 'Invalid number.');
  return Number(value);
}

function asQuery(value: unknown) {
  if (typeof value !== 'string' || !value.trim() || value.length > 280) {
    throw new HttpError(400, 'Enter a search of 1 to 280 characters.');
  }
  return value.trim();
}

async function smallJson(
  request: IncomingMessage,
  limit = 4_096,
  tooLong = 'Your search is too long.',
): Promise<Record<string, unknown>> {
  if (!request.headers['content-type']?.startsWith('application/json')) {
    request.resume();
    throw new HttpError(415, 'Expected JSON.');
  }
  if (Number(request.headers['content-length']) > limit) {
    request.resume();
    throw new HttpError(413, tooLong);
  }
  const chunks: Buffer[] = [];
  let size = 0;
  for await (const chunk of request.iterator({ destroyOnReturn: false }) as AsyncIterable<Buffer>) {
    size += chunk.length;
    if (size > limit) {
      request.resume();
      throw new HttpError(413, tooLong);
    }
    chunks.push(chunk);
  }
  try {
    const body: unknown = JSON.parse(Buffer.concat(chunks).toString('utf8'));
    if (body && typeof body === 'object' && !Array.isArray(body)) return body as Record<string, unknown>;
  } catch {
    // All malformed bodies get the same response.
  }
  throw new HttpError(400, 'Invalid JSON.');
}

function headers(response: ServerResponse) {
  response.setHeader('Cache-Control', 'no-store');
  response.setHeader('X-Content-Type-Options', 'nosniff');
  response.setHeader('Referrer-Policy', 'no-referrer');
  response.setHeader('X-Robots-Tag', 'noindex, nofollow');
  response.setHeader('Cross-Origin-Resource-Policy', 'same-origin');
  response.setHeader('Content-Security-Policy', [
    "default-src 'none'", "script-src 'self'", "style-src 'self' 'unsafe-inline'",
    "font-src 'self'", "img-src 'self'", "connect-src 'self'",
    "form-action 'self'", "base-uri 'none'", "frame-ancestors 'none'",
  ].join('; '));
}

function send(response: ServerResponse, status: number, type: string, value: string | Buffer) {
  response.writeHead(status, { 'Content-Type': type });
  response.end(value);
}

function json(response: ServerResponse, value: unknown, status = 200) {
  send(response, status, 'application/json; charset=utf-8', JSON.stringify(value));
}

function localizePage(template: string, language: string) {
  const label = (key: string) => translate(language, key).replace(/[&<>"']/g, character =>
    ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[character]!);
  return template.replace('<html lang="en"', `<html lang="${language}"`)
    .replace(/(data-i18n="([^"]+)">)[^<]*/g, (_match, tag, key) => tag + label(key))
    .replace(/aria-label="[^"]+" data-i18n-label="([^"]+)"/g, (_match, key) =>
      `aria-label="${label(key)}" data-i18n-label="${key}"`);
}

function loadAssets() {
  const buffers = new Map<string, { type: string; body: Buffer }>();
  const filenames = ['journal.css', 'controls.css', 'app.js', 'trends.js', 'ui.js', 'controls.js', 'i18n.js',
    'messages.js', 'login.js', 'insights.js', 'memory.js', 'filters.js', 'vocabulary.js', 'vocabulary.css', 'logo.png'];
  const fonts = readdirSync(new URL('fonts/', ASSET_DIR)).filter(file => file.endsWith('.woff2'));
  for (const file of [...filenames, ...fonts.map(font => `fonts/${font}`)]) {
    const extension = file.slice(file.lastIndexOf('.'));
    const body = readFileSync(new URL(file, ASSET_DIR));
    buffers.set(file, { type: TYPES[extension], body });
  }
  buffers.set('marked.js', { type: TYPES['.js'], body: readFileSync(new URL(import.meta.resolve('marked'))) });
  return buffers;
}

export function createJournalServer(
  url: URL,
  store: JournalData,
  auth: JournalAuth,
  memoryWriter?: Pick<Queries, 'setMemory'>,
): Server {
  const assets = loadAssets();
  const pages = Object.fromEntries(['index', 'login'].map(name => {
    const template = readFileSync(new URL(name + '.html', ASSET_DIR), 'utf8');
    return [name, { en: localizePage(template, 'en'), ru: localizePage(template, 'ru') }];
  }));
  let lastRelated = 0;

  async function handle(request: IncomingMessage, response: ServerResponse) {
    headers(response);
    // The configured origin owns callback URLs, independently of proxy headers.
    const target = new URL(request.url ?? '/', url.origin);
    if (target.origin !== url.origin) throw new HttpError(404, UNKNOWN);
    if (request.method === 'GET' && url.pathname !== '/' && target.pathname === url.pathname.slice(0, -1)) {
      response.writeHead(308, { Location: url.pathname }).end();
      return;
    }
    if (!target.pathname.startsWith(url.pathname)) throw new HttpError(404, UNKNOWN);
    const route = target.pathname.slice(url.pathname.length);
    const method = request.method;
    const session = auth.session(request);

    if (method === 'GET' && route === 'auth/start') {
      await auth.start(request, response);
      return;
    }
    if (method === 'GET' && route === 'auth/callback') {
      await auth.callback(request, response, target);
      return;
    }
    if (method === 'POST' && request.headers.origin !== url.origin) throw new HttpError(403, 'Request blocked.');
    if (method === 'POST' && route === 'auth/logout') {
      auth.logout(request, response);
      return;
    }

    if (method === 'GET' && route === '') {
      const savedLanguage = readCookie(request, 'journal-language');
      const language = savedLanguage === 'en' || savedLanguage === 'ru' ? savedLanguage : config.language === 'ru' ? 'ru' : 'en';
      response.setHeader('Vary', 'Cookie');
      send(response, 200, TYPES['.html'], pages[session ? 'index' : 'login'][language]);
      return;
    }
    if (method === 'GET' && !route.endsWith('.html')) {
      const asset = assets.get(route);
      if (asset) {
        send(response, 200, asset.type, asset.body);
        return;
      }
    }
    if (!route.startsWith('api/')) throw new HttpError(404, UNKNOWN);
    if (!session) throw new HttpError(401, 'Sign in to open your journal.');

    const params = target.searchParams;
    if (method === 'GET' && route === 'api/overview') return json(response, store.overview());
    if (method === 'GET' && route === 'api/vocabulary') {
      const [from, to] = vocabularyRange(params.get('from'), params.get('to'));
      const language = params.get('language') ?? 'auto';
      if (language !== 'auto' && language !== 'ru' && language !== 'en') throw new HttpError(400, 'Choose Russian or English.');
      return json(response, await store.vocabulary.summary(from, to, language, config.language === 'en' ? 'en' : 'ru'));
    }
    if (method === 'POST' && route === 'api/vocabulary/term') {
      const { from, to, language, kind, key } = await smallJson(request);
      if (language !== 'ru' && language !== 'en') throw new HttpError(400, 'Choose Russian or English.');
      if ((kind !== 'word' && kind !== 'marker') || typeof key !== 'string' || !/^[a-zа-яё][a-zа-яё' -]{0,59}$/i.test(key)) {
        throw new HttpError(400, 'Choose a word or expression.');
      }
      const detail = await store.vocabulary.detail(...vocabularyRange(from, to), language, kind, key);
      if (!detail) throw new HttpError(404, 'Word or expression not found.');
      return json(response, detail);
    }
    if (method === 'GET' && route === 'api/entry-filters') return json(response, store.filterOptions());
    if (method === 'GET' && route === 'api/activity') {
      const year = integer(params.get('year'));
      if (year < 1_000 || year > 9_999) throw new HttpError(400, 'Invalid year.');
      return json(response, store.activity(year));
    }
    if (method === 'GET' && route === 'api/entries') {
      const filter = entryFilter(Object.fromEntries(params));
      return json(response, store.entries(filter, integer(params.get('offset'), 0)));
    }
    if (method === 'GET' && route === 'api/metrics') {
      const from = readDate(params.get('from'), '0001-01-01');
      const to = readDate(params.get('to'), '9999-12-31');
      if (from > to) throw new HttpError(400, 'Invalid date range.');
      return json(response, store.dailyMetrics(from, to));
    }
    if (method === 'GET' && route === 'api/memory') return json(response, store.memory());
    if (method === 'POST' && route === 'api/memory') {
      if (!memoryWriter) throw new HttpError(503, 'Memory editing is unavailable.');
      const body = await smallJson(request, 65_536, 'Memory is too long.');
      const { content, revision } = body;
      if (typeof content !== 'string') throw new HttpError(400, 'Enter memory as text.');
      if (content.length > MEMORY_MAX_LENGTH) throw new HttpError(400, 'Memory is too long.');
      if (typeof revision !== 'number' || !Number.isSafeInteger(revision) || revision < 0) {
        throw new HttpError(400, 'Choose a valid memory revision.');
      }
      if (!memoryWriter.setMemory(content, revision)) {
        throw new HttpError(409, 'Memory changed while you were editing.');
      }
      return json(response, store.memory());
    }
    const previousRevision = route.match(/^api\/memory\/history\/(\d{1,9})$/)?.[1];
    if (method === 'GET' && previousRevision !== undefined) {
      const version = store.pastMemory(Number(previousRevision));
      if (!version) throw new HttpError(404, 'Memory version not found.');
      return json(response, version);
    }


    const entryId = route.match(/^api\/entries\/(\d{1,9})$/)?.[1];
    if (method === 'GET' && entryId) {
      const entry = store.entry(Number(entryId));
      if (!entry) throw new HttpError(404, 'Entry not found.');
      return json(response, entry);
    }
    const modelContextId = route.match(/^api\/entries\/(\d{1,9})\/model-context$/)?.[1];
    if (method === 'GET' && modelContextId) {
      const message = params.get('reply');
      const context = await store.modelContext(Number(modelContextId), message === null ? null : integer(message));
      if (!context) throw new HttpError(404, 'There is no model context for this item.');
      return json(response, context);
    }
    const summaryRoute = route.match(/^api\/summaries\/(daily|weekly|monthly)(?:\/([0-9-]+))?$/);
    if (method === 'GET' && summaryRoute) {
      const kind = summaryRoute[1] as 'daily' | 'weekly' | 'monthly';
      const id = summaryRoute[2];
      if (!id) return json(response, store.summaries(kind, integer(params.get('offset'), 0)));
      const summary = store.summary(kind, kind === 'daily' ? readDate(id, '') : integer(id));
      if (!summary) throw new HttpError(404, 'Summary not found.');
      return json(response, summary);
    }

    if (method === 'POST' && (route === 'api/search' || route === 'api/related')) {
      const body = await smallJson(request);
      const query = route === 'api/search' && (body.query === '' || body.query === undefined) ? '' : asQuery(body.query);
      const filter = entryFilter(body);
      if (route === 'api/search') return json(response, store.search(filter, query, integer(body.offset, 0)));
      if (!config.keys.openai) throw new HttpError(503, 'Related search is unavailable. Text search still works.');
      if (Date.now() - lastRelated < 1_500) throw new HttpError(429, 'Wait a moment before searching again.');
      lastRelated = Date.now();
      const embeddings = store.embeddings(filter, EMBEDDING_MODEL);
      if (!embeddings.length) return json(response, { rows: [] });
      const directIds = store.textMatchIds(filter, query);
      const candidates = embeddings.filter(row => !directIds.has(row.id));
      if (!candidates.length) return json(response, { rows: [] });
      let vector: Float32Array | null;
      try {
        vector = await computeEntryVector(query, AbortSignal.timeout(8_000));
      } catch {
        throw new HttpError(503, 'Related search is temporarily unavailable. Text search still works.');
      }
      if (!vector) return json(response, { rows: [] });
      const rows = candidates
        .map(({ vector: stored, ...entry }) => ({ entry, score: scoreEntryVector(vector, stored) }))
        .filter(row => row.score >= 0.3)
        .sort((a, b) => b.score - a.score)
        .slice(0, 12).map(row => row.entry);
      return json(response, { rows });
    }
    throw new HttpError(404, UNKNOWN);
  }

  return createServer((request, response) => {
    void handle(request, response).catch((error: unknown) => {
      if (response.headersSent || response.destroyed) {
        response.destroy();
        return;
      }
      if (error instanceof HttpError) {
        json(response, { error: error.message }, error.status);
      } else {
        const code = error instanceof Error && 'code' in error ? String(error.code) : 'unknown';
        logWarn('journal.request_failed', { code });
        json(response, { error: NO_DATA }, 500);
      }
    });
  });
}

export async function startConfiguredJournal() {
  if (!process.env.JOURNAL_URL) return;
  let database: Database.Database | undefined;
  try {
    const url = new URL(process.env.JOURNAL_URL);
    if (url.protocol !== 'https:' || url.username || url.password || url.search || url.hash) {
      throw new Error('JOURNAL_URL needs an HTTPS origin and optional mount path.');
    }
    if (!/^\/(?:[A-Za-z0-9_-]+\/)*[A-Za-z0-9_-]*\/?$/.test(url.pathname)) {
      throw new Error('Invalid journal mount path.');
    }
    if (!url.pathname.endsWith('/')) url.pathname += '/';
    const port = Number(process.env.JOURNAL_PORT || 8788);
    if (!Number.isInteger(port) || port < 1 || port > 65_535) throw new Error('Invalid JOURNAL_PORT.');
    const { JOURNAL_TELEGRAM_CLIENT_ID: id, JOURNAL_TELEGRAM_CLIENT_SECRET: secret, JOURNAL_TELEGRAM_OWNER_ID: owner } = process.env;
    if ((id && !/^\d+$/.test(id)) || (owner && !/^\d+$/.test(owner))) {
      throw new Error('Journal Telegram client and owner IDs must be numeric.');
    }
    const auth = id && secret && owner ? createTelegramAuth(url, id, secret, owner, db) : createPendingTelegramAuth(url);
    if (!id || !secret || !owner) logWarn('journal.telegram_setup_pending');
    database = new Database(DB_PATH, { readonly: true, fileMustExist: true });
    const server = createJournalServer(url, new JournalData(database), auth, queries);
    server.once('close', () => database?.close());
    await new Promise<void>((resolve, reject) => {
      server.once('error', reject);
      server.listen(port, '127.0.0.1', () => {
        server.off('error', reject);
        resolve();
      });
    });
    server.on('error', error => logWarn('journal.listener_failed', { code: (error as NodeJS.ErrnoException).code }));
    logInfo('journal.ready', { port, mount: url.pathname });
    return server;
  } catch (error) {
    database?.close();
    logWarn('journal.start_failed', { reason: error instanceof Error ? error.message : 'unknown' });
  }
}
