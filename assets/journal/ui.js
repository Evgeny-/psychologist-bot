import { locale, t } from './i18n.js';

export function escape(text) {
  return String(text).replace(/[&<>"']/g, char => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' })[char]);
}

const dateFormat = new Map();
export const dateFrom = iso => new Date(iso + 'T12:00:00Z');
export const isoFrom = date => date.toISOString().slice(0, 10);
export function plusDays(date, days) {
  return isoFrom(new Date(dateFrom(date).getTime() + days * 86_400_000));
}

export function fmt(date, options = { day:'numeric', month:'short', year:'numeric' }) {
  const key = locale() + JSON.stringify(options);
  if (!dateFormat.has(key)) dateFormat.set(key, new Intl.DateTimeFormat(locale(), { ...options, timeZone:'UTC' }));
  return dateFormat.get(key).format(dateFrom(date));
}

export function dateSpan(start, end) {
  if (start === end) return fmt(start);
  const a = start.slice(0, 4) === end.slice(0, 4) ? fmt(start, { day:'numeric', month:'short' }) : fmt(start);
  return a + ' – ' + fmt(end);
}

export function timeStamp(value) {
  if (!value) return '';
  const date = new Date(value.replace(' ', 'T') + 'Z');
  return Number.isNaN(date.getTime()) ? '' : new Intl.DateTimeFormat(locale(), {
    day:'numeric', month:'short', year:'numeric', hour:'2-digit', minute:'2-digit',
  }).format(date);
}

export function pageTitle(title) {
  return `<h1 class="visually-hidden">${escape(title)}</h1>`;
}

export function enter(element) {
  element.getAnimations().forEach(animation => animation.cancel());
  if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
    element.animate([{ opacity:0, transform:'translateY(4px)' }, { opacity:1, transform:'translateY(0)' }], {
      duration:170, easing:'cubic-bezier(.22,.67,.29,1)', fill:'none',
    });
  }
}

function searchToken(value) {
  return value.normalize('NFC').toLowerCase().replace(/ё/g, 'е').normalize('NFD')
    .replace(/(\p{Script=Latin})\p{M}+/gu, '$1');
}

const TERM = /[\p{L}\p{M}\p{N}]+/gu;

export function highlightText(text, query = '') {
  if (!query) return escape(text);
  const terms = new Set((query.match(TERM) || []).map(searchToken));
  let html = '';
  let offset = 0;
  for (const word of text.matchAll(TERM)) {
    if (!terms.has(searchToken(word[0]))) continue;
    html += escape(text.slice(offset, word.index)) + '<mark>' + escape(word[0]) + '</mark>';
    offset = word.index + word[0].length;
  }
  return html + escape(text.slice(offset));
}

export function plain(text, query = '') {
  return `<div class="prose plain">${highlightText(text, query)}</div>`;
}

/** Display the subset the bot uses for headings, quotes, and emphasis. */
export function formatted(text, query = '') {
  const blocks = String(text).trim().split(/\n\s*\n/);
  const inline = value => highlightText(value, query).replace(/\*\*([^*\n]+)\*\*/g, '<strong>$1</strong>');
  return '<div class="prose">' + blocks.filter(Boolean).map(block => {
    const lines = block.split('\n').map(line => line.trimEnd());
    const heading = lines[0].match(/^#{1,6}\s+(.+)$/);
    const title = heading ? `<h3>${inline(heading[1])}</h3>` : '';
    if (heading) lines.shift();
    if (!lines.length) return title;
    if (lines.every(line => /^>\s?/.test(line))) {
      return title + `<blockquote>${lines.map(line => inline(line.replace(/^>\s?/, ''))).join('<br>')}</blockquote>`;
    }
    return title + `<p>${lines.map(inline).join('<br>')}</p>`;
  }).join('') + '</div>';
}

export async function api(path, body) {
  const init = body ? { method:'POST', headers:{ 'Content-Type':'application/json' }, body:JSON.stringify(body) } : undefined;
  const response = await fetch('./api/' + path, init);
  if (response.status === 401) {
    location.replace(new URL('./', location.href));
    throw new Error(t('Your session expired.'));
  }
  if (!response.ok) {
    const payload = await response.json().catch(() => null);
    const error = new Error(t(payload?.error || 'The journal could not load this view.'));
    error.status = response.status;
    throw error;
  }
  return response.json();
}

export function applyTheme() {
  let preference;
  try { preference = localStorage.getItem('journal-appearance'); } catch { /* Private browser mode. */ }
  if (preference !== 'light' && preference !== 'dark') preference = matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  document.documentElement.dataset.theme = preference;
  return preference;
}

applyTheme();
