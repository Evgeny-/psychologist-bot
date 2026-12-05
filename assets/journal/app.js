import { api, dateFrom, dateSpan, enter, escape, fmt, formatted, highlightText, isoFrom, pageTitle, plain, plusDays, timeStamp } from './ui.js';
import { currentLanguage, count as formatCount, locale, setLanguage, t } from './i18n.js';
import { bindLanguage, bindPreferences, bindTabs, bindTheme, icon, navigationLink, select, tabs, updateIndicator } from './controls.js';
import { extractedDetails } from './insights.js';
import { archiveFilters, bindArchiveFilters, defaultFilters, filterCount } from './filters.js';
import { renderMemory } from './memory.js';
import { renderTrends } from './trends.js';
import { renderVocabulary } from './vocabulary.js';

const view = document.querySelector('#view');
const nav = document.querySelector('.main-nav');
const mobile = matchMedia('(max-width: 760px)');
const kinds = [['daily','Daily summaries tab'],['weekly','Weekly summaries tab'],['monthly','Monthly summaries tab']];
const dateOnly = { day:'numeric', month:'short' };
const localized = options => options.map(([key,label]) => [key,t(label)]);
const metricNames = { mood:'Mood', productivity:'Productivity', routine:'Routine', anxiety:'Anxiety', stress:'Stress' };
const archive = { advanced:{ ...defaultFilters }, from:'', to:'', query:'', selected:null, mobileReader:false, listScroll:0, calendarOpen:readCalendarPreference() };
let overview;
let tabSequence = 0;
let activeChartCleanup;
let summaryKind = 'daily';

function readCalendarPreference() {
  try { return localStorage.getItem('journal-calendar') === 'open'; } catch { return false; }
}

const capitalize = text => text.charAt(0).toLocaleUpperCase(locale()) + text.slice(1);

function longDate(iso, weekday = true) {
  const sameYear = iso.slice(0, 4) === overview.today.slice(0, 4);
  const options = { day:'numeric', month:'long', ...(weekday ? { weekday:'long' } : {}), ...(sameYear ? {} : { year:'numeric' }) };
  return capitalize(fmt(iso, options));
}

function dayHeading(iso) {
  const relative = iso === overview.today ? 'Today' : iso === plusDays(overview.today, -1) ? 'Yesterday' : '';
  return `<h3 class="day-head"><span class="day-name">${relative ? t(relative) : escape(longDate(iso))}</span>
    ${relative ? `<span class="day-date">${escape(longDate(iso))}</span>` : ''}</h3>`;
}

// Dictated transcripts arrive as one block. Show long ones as paragraphs of a few sentences.
function transcript(text, query) {
  if (text.length < 700 || /\n/.test(text)) return plain(text, query);
  const sentences = text.split(/(?<=[.!?…]["»”)]*)\s+/);
  const blocks = [];
  let current = '';
  for (const sentence of sentences) {
    current += (current ? ' ' : '') + sentence;
    if (current.length >= 420) {
      blocks.push(current.trim());
      current = '';
    }
  }
  if (current.trim()) blocks.push(current.trim());
  return `<div class="prose">${blocks.map(block => `<p>${highlightText(block, query)}</p>`).join('')}</div>`;
}

function minutes(seconds) {
  if (seconds == null) return '';
  return seconds < 60 ? t('{n} s', { n:seconds }) : t('{n} min', { n:Math.round(seconds / 60) });
}

function status(message, role = 'status') {
  return `<p class="status-text" role="${role}">${escape(t(message))}</p>`;
}

function errorPanel(error, retry = false) {
  return `<div class="status-panel">${status(error.message, 'alert')}${retry ? `<button class="quiet-button" data-retry>${t('Try again')}</button>` : ''}</div>`;
}

function route() {
  const page = location.hash.slice(1).split('/')[0];
  return ['archive', 'trends', 'vocabulary', 'summaries', 'memory'].includes(page) ? page : 'archive';
}

function filters() {
  return { from:archive.from, to:archive.to, ...archive.advanced };
}

function dateSelection() {
  if (!archive.from || !archive.to) return '';
  return archive.from === archive.to ? fmt(archive.from) : dateSpan(archive.from, archive.to);
}

function calendarMarkup(rows, year) {
  const counts = new Map(rows.map(row => [row.date, row.count]));
  const first = dateFrom(`${year}-01-01`);
  const end = dateFrom(`${year}-12-31`);
  const start = new Date(first);
  start.setUTCDate(start.getUTCDate() - (start.getUTCDay() + 6) % 7);
  const weeks = Math.ceil(((end - start) / 86_400_000 + 1) / 7);
  const firstDate = overview.archive.first;
  const today = overview.today;
  const lastInGrid = today.startsWith(String(year)) ? today : isoFrom(end);
  const active = archive.from && archive.from === archive.to && archive.from.startsWith(String(year)) ? archive.from : lastInGrid;

  const months = Array.from({ length:12 }, (_, i) => {
    const date = new Date(Date.UTC(year, i, 1, 12));
    const col = Math.floor((date - start) / 604_800_000) + 2;
    return `<span class="month" style="grid-column:${col};grid-row:1">${fmt(isoFrom(date), { month:'short' })}</span>`;
  }).join('');
  const weekdays = ['Mon','','Wed','','Fri','',''].map((day, i) =>
    `<span class="day-label" style="grid-column:1;grid-row:${i + 2}">${day ? t(day) : ''}</span>`).join('');
  const cells = Array.from({ length:weeks * 7 }, (_, i) => {
    const iso = isoFrom(new Date(start.getTime() + i * 86_400_000));
    const grid = `grid-column:${Math.floor(i / 7) + 2};grid-row:${i % 7 + 2}`;
    if (iso < isoFrom(first) || iso > isoFrom(end) || iso > today) return `<span class="cell blank" style="${grid}"></span>`;
    const count = counts.get(iso) || 0;
    const label = `${fmt(iso)} · ${formatCount('entries', count)}`;
    const selected = iso === archive.from && iso === archive.to;
    return `<button class="cell" style="${grid}" data-date="${iso}" data-level="${Math.min(3, count)}"
      aria-label="${escape(label)}" aria-pressed="${selected}" tabindex="${iso === active ? 0 : -1}"></button>`;
  }).join('');
  const oldest = Number(firstDate?.slice(0, 4) || today.slice(0, 4));
  const recent = Math.max(Number(today.slice(0, 4)), oldest);
  const years = Array.from({ length:recent - oldest + 1 }, (_, index) => recent - index);
  return `<section class="activity" aria-labelledby="activity-title">
    <div class="section-head activity-heading">
      <h2 id="activity-title">${t('Entry activity')}</h2>
      <div class="filter-bar calendar-tools">
        <label class="jump"><span>${t('Jump to date')}</span><input type="date" id="jump" min="${firstDate || today}" max="${today}" value="${archive.from === archive.to ? archive.from : ''}" aria-label="${t('Jump to date')}"></label>
        ${select('year',t('Activity year'),years.map(item => [item, item]),year)}
      </div>
    </div>
    <div class="calendar-scroll"><div class="calendar" role="group" aria-label="${t('Activity by day. Use arrow keys to browse dates.')}" style="--weeks:${weeks}">${months}${weekdays}${cells}</div></div>
    <div class="activity-foot"><span>${t('Select a day to see its entries')}</span><div class="legend" aria-label="${t('From no entries to three or more')}"><span>${t('Fewer')}</span><span class="cell"></span><span class="cell" data-level="1"></span><span class="cell" data-level="2"></span><span class="cell" data-level="3"></span><span>${t('More')}</span></div></div>
    <div class="calendar-tooltip" aria-hidden="true" hidden></div>
  </section>`;
}

function bindCalendarTooltip(activity) {
  const scroller = activity.querySelector('.calendar-scroll');
  const tooltip = activity.querySelector('.calendar-tooltip');
  const hide = () => { tooltip.hidden = true; };
  function show(event) {
    const cell = event.target.closest('button[data-date]');
    if (!cell) return;
    tooltip.textContent = cell.getAttribute('aria-label');
    tooltip.hidden = false;
    const area = activity.getBoundingClientRect();
    const rect = cell.getBoundingClientRect();
    const centered = rect.left - area.left + (rect.width - tooltip.offsetWidth) / 2;
    tooltip.style.left = Math.max(6, Math.min(centered, area.width - 6 - tooltip.offsetWidth)) + 'px';
    tooltip.style.top = (rect.top - area.top - tooltip.offsetHeight - 7) + 'px';
  }
  scroller.addEventListener('pointerover', show);
  scroller.addEventListener('pointerout', hide);
  scroller.addEventListener('focusin', show);
  scroller.addEventListener('focusout', hide);
  scroller.addEventListener('scroll', hide, { passive:true });
  scroller.addEventListener('keydown', event => { if (event.key === 'Escape') hide(); });
}

function entryType(item) {
  return item.type.includes('voice') ? 'Voice' : item.source === 'archive' ? 'Imported' : 'Text';
}

function timeIcon(localTime) {
  const match = /^([01]\d|2[0-3]):[0-5]\d/.exec(localTime || '');
  if (!match) return '';
  const hour = Number(match[1]);
  const [symbol, description] = hour < 5 ? ['midnight', 'Night'] : hour < 12 ? ['sunrise', 'Morning']
    : hour < 18 ? ['daylight', 'Afternoon'] : ['sunset', 'Evening'];
  return `<span class="time-of-day time-${symbol}" role="img" aria-label="${t(description)}" title="${t(description)}">${icon(symbol)}</span>`;
}

function moodBadge(value) {
  if (value == null) return '';
  const [tone, label] = value < 4 ? ['low','Low mood'] : value < 7 ? ['mid','Moderate mood'] : ['high','Good mood'];
  const score = value.toLocaleString(locale(), { maximumFractionDigits:1 });
  const description = t('{mood}, {score} out of 10', { mood:t(label), score });
  return `<span class="entry-score mood-${tone}" title="${description}">${icon('mood-' + tone)}
    <span aria-hidden="true">${score}</span><span class="visually-hidden">${description}</span></span>`;
}

function entryRow(item, query = '', grouped = false) {
  const type = entryType(item);
  const excerpt = item.excerpt || (type === 'Voice' ? 'Transcript unavailable' : 'Text unavailable');
  const length = type === 'Voice' ? minutes(item.duration_seconds ?? item.duration) : t(type);
  const date = fmt(item.date, item.date.startsWith(overview.today.slice(0, 4)) ? dateOnly : undefined);
  const section = item.passage === 'reflection' ? 'reflection' : 'transcript';
  const when = [grouped ? '' : `<time datetime="${item.date}">${escape(date)}</time>`,
    item.local_time ? `<span class="entry-clock">${timeIcon(item.local_time)}${escape(item.local_time)}</span>` : ''].filter(Boolean).join('');
  return `<button type="button" class="entry" data-entry="${item.id}" data-section="${section}" aria-current="${archive.selected === item.id}">
    <span class="meta entry-meta"><span class="entry-when">${when}</span>
      <span class="entry-kind" title="${t(type)}">${icon(type === 'Voice' ? 'voice' : 'text')}<span>${escape(length || t(type))}</span></span>
      ${moodBadge(item.mood)}</span>
    <span class="entry-excerpt">${highlightText(item.excerpt ? (section === 'reflection' ? excerpt.replace(/\*\*/g, '') : excerpt) : t(excerpt), query)}</span>
    ${section === 'reflection' ? `<span class="match-source">${t('Reflection')}</span>` : ''}
  </button>`;
}

function groupedRows(rows) {
  let day = '';
  return rows.map(item => {
    const head = item.date !== day ? dayHeading(item.date) : '';
    day = item.date;
    return head + entryRow(item, '', true);
  }).join('');
}

function modelName(item) {
  return [item.provider, item.model].filter(Boolean).map(escape).join(' · ');
}

function readerMarkup(entry, query) {
  const type = entryType(entry);
  const label = type === 'Voice' ? 'Transcript' : 'Entry';
  const date = capitalize(fmt(entry.date, { weekday:'long', day:'numeric', month:'long', year:'numeric' }));
  const duration = minutes(entry.duration);
  const reflection = entry.reflections.length ? `
    <section class="entry-section" aria-labelledby="reflection">
      <h3 id="reflection" tabindex="-1">${t(entry.reflections.length === 1 ? 'Reflection' : 'Reflections')}</h3>
      ${entry.reflections.map(item => `<div class="reflection">${modelName(item) ? `<p class="meta">${modelName(item)}</p>` : ''}${formatted(item.text, query)}${extractedDetails(item.details)}</div>`).join('')}
    </section>` : '';
  const conversation = entry.conversation.length ? `
    <section class="entry-section" aria-labelledby="conversation-title">
      <h3 id="conversation-title" tabindex="-1">${t('Conversation')}</h3>
      <div class="conversation">${entry.conversation.map(item => `<div class="message ${item.role === 'user' ? 'message-you' : 'message-bot'}">
        <p class="message-meta"><strong>${t(item.role === 'user' ? 'You' : 'Journal bot')}</strong>
          <span>${escape(timeStamp(item.createdAt))}</span></p>${item.role === 'user' ? plain(item.text, query) : formatted(item.text, query)}
      </div>`).join('')}</div>
    </section>` : '';
  const credits = entry.credits.length ? `<section class="entry-section"><h3>${t('Recognition from others')}</h3>
    <ul class="signal-list">${entry.credits.map(value => `<li>${escape(value)}</li>`).join('')}</ul></section>` : '';
  const samples = entry.metrics.flatMap(values => Object.entries(values).filter(([, value]) => value != null));
  const scores = samples.length ? `<section class="entry-section"><h3 id="scores" tabindex="-1">${t('Scores')}</h3><dl class="entry-scores">
    ${samples.map(([key, value]) => `<div><dt>${t(metricNames[key])}</dt><dd>${value}<span> / 10</span></dd></div>`).join('')}
  </dl></section>` : '';
  const followUps = entry.conversation.filter(item => item.role === 'user');
  const toc = [['transcript', label], reflection && ['reflection', entry.reflections.length === 1 ? 'Reflection' : 'Reflections'],
    conversation && ['conversation-title', 'Conversation'], scores && ['scores', 'Scores']].filter(Boolean);
  const technical = entry.text ? `<details class="entry-section technical" data-model-entry="${entry.id}">
    <summary>${t('Model details')}</summary>
    <p class="subtitle">${t('Rebuilt using the current prompt rules and saved context. The response is from the original entry or conversation.')}</p>
    ${followUps.length ? `<div class="filter-bar model-filter"><label for="model-turn-button">${t('Request')}</label>
      ${select('model-turn', t('Request'), [['entry', t('Entry reflection')], ...followUps.map(item => [item.id, t('Reply') + ' · ' + timeStamp(item.createdAt)])], 'entry')}
    </div>` : ''}
    <div class="request-body"></div>
  </details>` : '';
  return `<article class="reader" aria-labelledby="entry-title">
    <header class="reader-head">
      <button class="mobile-back quiet-button" type="button" data-reader-back>${icon('back')} ${t('Entries')}</button>
      <p class="meta reader-kicker"><span class="type-tile">${icon(type === 'Voice' ? 'voice' : 'text')}</span>
        ${[t(type), entry.time ? escape(entry.time) : '', duration].filter(Boolean).map(part => `<span>${part}</span>`).join('')}
        ${moodBadge(samples.find(([key]) => key === 'mood')?.[1])}</p>
      <h2 id="entry-title" tabindex="-1">${escape(date)}</h2>
      ${toc.length > 1 ? `<nav class="reader-toc" aria-label="${t('Sections')}">${toc.map(([id, label]) =>
        `<button type="button" data-jump="${id}">${t(label)}</button>`).join('')}</nav>` : ''}
    </header>
    <section class="entry-section first-section" aria-labelledby="transcript">
      <h3 id="transcript" tabindex="-1">${t(label)}</h3>
      ${entry.text ? type === 'Voice' ? transcript(entry.text, query) : plain(entry.text, query) : status(type === 'Voice' ? 'Transcript unavailable.' : 'Text unavailable.')}
    </section>
    ${reflection}${credits}${conversation}${scores}${technical}
  </article>`;
}

async function renderArchive(region) {
  archive.year ??= Number((overview.archive.last || overview.today).slice(0, 4));
  const body = document.createElement('section');
  body.innerHTML = pageTitle(t('Archive')) + `
    <div class="archive-search-tools"><form class="search" id="archive-search">
      ${icon('search')}<input type="search" name="query" maxlength="280" aria-label="${t('Search entries')}"
        value="${escape(archive.query)}" placeholder="${t('Search transcripts and reflections…')}" autocomplete="off">
      <button class="primary" type="submit">${t('Search')}</button>
    </form><button class="quiet-button calendar-toggle" type="button" data-calendar-toggle aria-expanded="${archive.calendarOpen}"
      aria-controls="archive-context">${icon('calendar')}<span>${t('Calendar')}</span></button>${archiveFilters(archive.advanced)}</div>
    <div class="results-note" aria-live="polite"></div>
    <div id="archive-context"></div>
    <div class="workspace archive-workspace">
      <div class="timeline" aria-label="${t('Archive entries')}"></div>
      <div class="reader-slot"></div>
    </div>`;
  region.replaceChildren(body);
  const list = body.querySelector('.timeline');
  const context = body.querySelector('#archive-context');
  const reader = body.querySelector('.reader-slot');
  const workspace = body.querySelector('.archive-workspace');
  const note = body.querySelector('.results-note');
  let loadId = 0;
  let filterVersion = 0;
  let readerId = 0;
  let activityId = 0;
  let page = { rows:[], next:null };
  let relatedRows;
  let relatedError;
  let relatedLoading = false;
  let currentNote = '';
  const isSearching = () => !!archive.query || filterCount(archive.advanced) > 0;
  bindArchiveFilters(body.querySelector('.archive-filters'), archive.advanced, values => {
    archive.advanced = values;
    void loadList();
  });

  function updateNotes(message) {
    if (message !== undefined) currentNote = message;
    const date = dateSelection();
    note.innerHTML = (isSearching() && currentNote ? `<span>${escape(t(currentNote))}</span>` : '') +
      (archive.query ? `<button type="button" data-clear-search>${t('Clear search')}</button>` : '') +
      (date ? `<span class="filter-chip">${date}<button type="button" data-clear-date aria-label="${t('Remove date filter')}">×</button></span>` : '');
    note.hidden = !isSearching() && !date;
  }

  function showRelated() {
    context.innerHTML = `<div class="related-action">
      <button class="quiet-button" type="button" data-related ${relatedLoading ? 'disabled' : ''}>
        ${t(relatedLoading ? 'Finding related entries…' : relatedRows ? 'Hide related entries' : 'Find related entries')}
      </button>
      <p>${t('Finds entries close in meaning. Only this phrase is sent to OpenAI.')}</p>
    </div>${relatedError ? status(relatedError, 'alert') : ''}`;
  }

  async function showContext() {
    const issue = ++activityId;
    if (archive.query) {
      showRelated();
      return;
    }
    if (isSearching() || !archive.calendarOpen) {
      context.replaceChildren();
      return;
    }
    const previousPosition = context.querySelector('.calendar-scroll')?.scrollLeft;
    try {
      const rows = await api('activity?' + new URLSearchParams({ year:archive.year }));
      if (!body.isConnected || activityId !== issue) return;
      context.innerHTML = calendarMarkup(rows, archive.year);
      const scroller = context.querySelector('.calendar-scroll');
      if (archive.calendarYear === archive.year && previousPosition !== undefined) scroller.scrollLeft = previousPosition;
      else if (String(archive.year) === overview.today.slice(0, 4)) scroller.scrollLeft = scroller.scrollWidth;
      archive.calendarYear = archive.year;
      bindCalendarTooltip(context.querySelector('.activity'));
    } catch (error) {
      if (body.isConnected && activityId === issue) context.innerHTML = status(error.message, 'alert');
    }
  }

  function renderList() {
    const hasRows = page.rows.length > 0;
    list.innerHTML = `<div class="timeline-head"><h2>${t(isSearching() ? 'Search results' : 'Entries')}</h2></div>
      <div class="entry-list">${hasRows ? archive.query ? page.rows.map(item => entryRow(item, archive.query)).join('') : groupedRows(page.rows) :
        status(archive.query ? 'No text matches.' : 'No entries match this view.')}
      ${page.next !== null ? `<button class="more" type="button" data-older>${t(archive.query ? 'More matches' : 'Load older entries')}</button>` : ''}
      ${relatedRows ? `<h3 class="group-label">${t('Related entries')}</h3>${relatedRows.length ? relatedRows.map(item => entryRow(item)).join('') :
        status('No additional related entries.')}` : ''}</div>`;
  }

  function updateSelection() {
    for (const row of list.querySelectorAll('[data-entry]')) {
      row.setAttribute('aria-current', String(Number(row.dataset.entry) === archive.selected));
    }
    workspace.classList.toggle('reading', archive.mobileReader);
  }

  async function loadEntry(id, detail = {}) {
    const issue = ++readerId;
    if (!id) {
      archive.selected = null;
      updateSelection();
      reader.replaceChildren();
      return;
    }
    reader.setAttribute('aria-busy', 'true');
    try {
      const entry = await api('entries/' + id);
      if (!body.isConnected || readerId !== issue) return;
      archive.selected = id;
      if (detail.user && mobile.matches) {
        archive.listScroll = window.scrollY;
        archive.mobileReader = true;
      }
      reader.innerHTML = readerMarkup(entry, archive.query);
      updateSelection();
      enter(reader.firstElementChild);
      const match = detail.user && archive.query ? reader.querySelector('mark') : null;
      if (match) {
        if (mobile.matches) reader.querySelector('#entry-title')?.focus({ preventScroll:true });
        match.scrollIntoView({ block:'center' });
      } else if (detail.user && mobile.matches) {
        const reflection = detail.section === 'reflection' ? reader.querySelector('#reflection') : null;
        const target = reflection || reader.querySelector('#entry-title');
        target?.focus({ preventScroll:true });
        (reflection || reader.firstElementChild)?.scrollIntoView({ block:'start' });
      }
    } catch (error) {
      if (body.isConnected && readerId === issue) reader.innerHTML = errorPanel(error);
    } finally {
      if (readerId === issue) reader.removeAttribute('aria-busy');
    }
  }

  async function loadList({ more = false, focus } = {}) {
    const issue = ++loadId;
    const offset = more ? page.next : 0;
    if (offset === null) return;
    const scroller = list.querySelector('.entry-list');
    const before = scroller?.scrollTop || 0;
    if (!more) {
      readerId++;
      reader.removeAttribute('aria-busy');
      filterVersion++;
      relatedRows = undefined;
      relatedError = undefined;
      relatedLoading = false;
      archive.mobileReader = false;
      workspace.classList.remove('reading');
      updateNotes(archive.query ? 'Searching…' : '');
      list.setAttribute('aria-busy', 'true');
      if (!list.childElementCount) list.innerHTML = status(searchingLabel());
      void showContext();
    }
    const query = archive.query;
    const searching = isSearching();
    try {
      const input = { ...filters(), offset };
      const result = searching
        ? await api('search', { ...input, query })
        : await api('entries?' + new URLSearchParams(input));
      if (!body.isConnected || loadId !== issue) return;
      if (more) {
        const previous = new Set(page.rows.map(item => item.id));
        page = { ...result, rows:[...page.rows, ...result.rows.filter(item => !previous.has(item.id))] };
      } else {
        page = result;
      }
      if (query) {
        const total = result.total;
        updateNotes(total
          ? t('{count} for “{query}”', { count:formatCount('matches',total), query })
          : t('No text matches for “{query}”', { query }));
      } else if (searching) updateNotes(formatCount('matches', result.total));
      renderList();
      if (more) {
        list.querySelector('.entry-list').scrollTop = before;
        list.querySelector('[data-older]')?.focus({ preventScroll:true });
      } else {
        const selected = page.rows.find(item => item.id === archive.selected) || page.rows[0];
        await loadEntry(selected?.id ?? null);
        if (typeof focus === 'string') body.querySelector(focus)?.focus({ preventScroll:true });
      }
    } catch (error) {
      if (!body.isConnected || loadId !== issue) return;
      if (more) {
        const alert = document.createElement('p');
        alert.className = 'status-text';
        alert.role = 'alert';
        alert.textContent = error.message;
        list.append(alert);
      } else {
        updateNotes('');
        list.innerHTML = errorPanel(error, true);
        reader.replaceChildren();
      }
    } finally {
      if (loadId === issue) list.removeAttribute('aria-busy');
    }
  }

  function searchingLabel() {
    return isSearching() ? 'Searching entries…' : 'Loading entries…';
  }

  async function loadRelated() {
    if (relatedRows) {
      relatedRows = undefined;
      showRelated();
      renderList();
      context.querySelector('[data-related]')?.focus();
      if (!page.rows.some(item => item.id === archive.selected)) await loadEntry(page.rows[0]?.id ?? null);
      return;
    }
    const issue = filterVersion;
    relatedLoading = true;
    relatedError = undefined;
    showRelated();
    try {
      const result = await api('related', { ...filters(), query:archive.query });
      if (!body.isConnected || issue !== filterVersion) return;
      relatedRows = result.rows;
      renderList();
    } catch (error) {
      if (body.isConnected && issue === filterVersion) relatedError = error.message;
    } finally {
      if (body.isConnected && issue === filterVersion) {
        relatedLoading = false;
        showRelated();
        context.querySelector('[data-related]')?.focus({ preventScroll:true });
      }
    }
  }

  function setDay(date) {
    archive.from = archive.from === date && archive.to === date ? '' : date;
    archive.to = archive.from;
    if (date) archive.year = Number(date.slice(0, 4));
    void loadList({ focus:date ? `[data-date="${date}"]` : '#jump' });
  }

  body.querySelector('#archive-search').addEventListener('submit', event => {
    event.preventDefault();
    archive.query = String(new FormData(event.currentTarget).get('query') || '').trim();
    void loadList();
  });
  body.addEventListener('click', event => {
    const button = event.target.closest('button');
    if (!button) return;
    if (button.dataset.entry) void loadEntry(Number(button.dataset.entry), { user:true, section:button.dataset.section });
    if ('date' in button.dataset) setDay(button.dataset.date);
    if ('older' in button.dataset) void loadList({ more:true });
    if ('related' in button.dataset) void loadRelated();
    if ('retry' in button.dataset) void loadList();
    if ('jump' in button.dataset) {
      const target = reader.querySelector('#' + button.dataset.jump);
      target?.scrollIntoView({ block:'start', behavior:matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
      target?.focus({ preventScroll:true });
    }
    if ('calendarToggle' in button.dataset) {
      archive.calendarOpen = !archive.calendarOpen;
      button.setAttribute('aria-expanded', String(archive.calendarOpen));
      try { localStorage.setItem('journal-calendar', archive.calendarOpen ? 'open' : 'closed'); } catch { /* Optional preference. */ }
      void showContext();
    }
    if ('clearSearch' in button.dataset) {
      archive.query = '';
      body.querySelector('input[name="query"]').value = '';
      void loadList({ focus:'input[name="query"]' });
    }
    if ('clearDate' in button.dataset) {
      archive.from = archive.to = '';
      void loadList({ focus:isSearching() ? '.archive-filters summary' : '#jump' });
    }
    if ('readerBack' in button.dataset) {
      archive.mobileReader = false;
      updateSelection();
      window.scrollTo(0, archive.listScroll);
      list.querySelector(`[data-entry="${archive.selected}"]`)?.focus({ preventScroll:true });
    }
  });

  body.addEventListener('change', async event => {
    const field = event.target;
    if (field.id === 'year') {
      archive.year = Number(field.value);
      await showContext();
      context.querySelector('#year')?.focus({ preventScroll:true });
    }
    if (field.id === 'jump' && field.validity.valid) setDay(field.value);
  });

  body.addEventListener('keydown', event => {
    const date = event.target.dataset.date;
    const shift = { ArrowLeft:-7, ArrowRight:7, ArrowUp:-1, ArrowDown:1 }[event.key];
    if (!date || !shift) return;
    event.preventDefault();
    const day = dateFrom(date);
    day.setUTCDate(day.getUTCDate() + shift);
    const target = context.querySelector(`[data-date="${isoFrom(day)}"]`);
    if (target) {
      event.target.tabIndex = -1;
      target.tabIndex = 0;
      target.focus();
    }
  });

  async function loadModelContext(details) {
    const target = details.querySelector('.request-body');
    const reply = details.querySelector('#model-turn')?.value || 'entry';
    const token = (Number(details.dataset.sequence) || 0) + 1;
    details.dataset.sequence = String(token);
    details.dataset.loaded = 'true';
    target.innerHTML = status('Rebuilding context…');
    try {
      const result = await api(`entries/${details.dataset.modelEntry}/model-context${reply === 'entry' ? '' : '?reply=' + reply}`);
      if (details.dataset.sequence !== String(token) || !details.isConnected) return;
      const codeBlock = text => `<pre tabindex="0">${escape(text)}</pre>`;
      target.innerHTML = `<section class="model-block"><h3>${t('System prompt')}</h3>${codeBlock(result.systemPrompt)}</section>
        <section class="model-block"><h3>${t('Reconstructed messages')}</h3>
          ${result.messages.map(message => `<div class="model-message"><p class="meta">${t(message.role === 'user' ? 'User' : 'Assistant')}</p>${codeBlock(message.content)}</div>`).join('')}
        </section>
        <section class="model-block"><h3>${t('Saved response')}</h3>
          ${result.responses.length ? result.responses.map(item => `<div class="reflection"><p class="meta">${modelName(item)}</p>${formatted(item.text)}${extractedDetails(item.details)}</div>`).join('') :
          `<p class="subtitle">${t('There is no saved response for this request.')}</p>`}
        </section>`;
    } catch (error) {
      if (details.dataset.sequence === String(token)) {
        target.innerHTML = errorPanel(error);
        delete details.dataset.loaded;
      }
    }
  }

  body.addEventListener('toggle', event => {
    const details = event.target;
    if (!(details instanceof HTMLDetailsElement) || !details.dataset.modelEntry) return;
    if (details.open && !details.dataset.loaded) {
      void loadModelContext(details);
    } else if (!details.open) {
      details.dataset.sequence = String((Number(details.dataset.sequence) || 0) + 1);
      delete details.dataset.loaded;
      details.querySelector('.request-body').replaceChildren();
    }
  }, true);
  body.addEventListener('change', event => {
    if (event.target.id === 'model-turn') void loadModelContext(event.target.closest('details'));
  });

  await loadList();
}

async function renderSummaries(region) {
  region.innerHTML = pageTitle(t('Summaries')) +
    tabs('summary-period', t('Summary period'), localized(kinds), summaryKind, 'summary-panel') +
    `<div id="summary-panel" role="tabpanel" aria-labelledby="summary-period-${summaryKind}"></div>`;
  const panel = region.querySelector('#summary-panel');
  let sequence = 0;
  let activeKind;
  let rows = [];
  let next = null;
  let selected = null;
  const cached = new Map();

  function detailMarkup(summary, kind) {
    return `<article class="text-panel">
      <button class="mobile-back quiet-button" type="button" data-summary-back>${icon('back')} ${t('Summaries')}</button>
      <p class="meta">${dateSpan(summary.start, summary.end)}${summary.type?.startsWith('test_') ? ' · ' + t('On demand') : ''}</p>
      <h2 tabindex="-1">${t({ daily:'Daily recap', weekly:'Weekly reflection', monthly:'Monthly reflection' }[kind])}</h2>
      ${formatted(summary.text)}
      ${navigationLink('#archive',t('Open this period in Archive'),`data-from="${summary.start}" data-to="${summary.end}"`)}
    </article>`;
  }

  function renderRows() {
    const list = panel.querySelector('.entry-list');
    const scroll = list.scrollTop;
    list.innerHTML = rows.map(row => `<button type="button" class="entry" data-summary="${row.id}" aria-current="${String(row.id) === selected}">
      <time class="meta" datetime="${row.start}">${dateSpan(row.start, row.end)}${row.type?.startsWith('test_') ? ' · ' + t('On demand') : ''}</time>
      <span class="entry-excerpt">${escape(row.excerpt.replace(/[#*]+(?=\s|$)|\*\*/g, '').trim())}</span></button>`).join('')
      + (next !== null ? `<button class="more" type="button" data-more-summaries>${t('Load older summaries')}</button>` : '');
    list.scrollTop = scroll;
  }

  async function fetchDetail(kind, id) {
    const key = kind + '/' + id;
    if (!cached.has(key)) {
      cached.set(key, api('summaries/' + key).catch(error => {
        cached.delete(key);
        throw error;
      }));
    }
    return cached.get(key);
  }

  function busy(value) {
    panel.setAttribute('aria-busy', String(value));
  }

  async function open(id) {
    const issue = ++sequence;
    const kind = activeKind;
    busy(true);
    try {
      const summary = await fetchDetail(kind, id);
      if (issue !== sequence || !panel.isConnected) return;
      selected = String(id);
      for (const row of panel.querySelectorAll('[data-summary]')) row.setAttribute('aria-current', String(row.dataset.summary === selected));
      const content = panel.querySelector('.summary-detail');
      content.innerHTML = detailMarkup(summary, kind);
      enter(content.firstElementChild);
      if (mobile.matches) {
        panel.querySelector('.workspace').classList.add('reading');
        content.querySelector('h2').focus({ preventScroll:true });
        panel.scrollIntoView({ block:'start' });
      }
    } catch (error) {
      if (issue === sequence && panel.isConnected) {
        panel.querySelector('.summary-message').innerHTML = status(error.message, 'alert');
      }
    } finally {
      if (issue === sequence) busy(false);
    }
  }

  async function load(more = false) {
    const issue = ++sequence;
    const kind = summaryKind;
    if (more && next === null) return;
    busy(true);
    if (!panel.firstElementChild) panel.innerHTML = status('Loading summaries…');
    try {
      const result = await api(`summaries/${kind}?offset=${more ? next : 0}`);
      const first = !more && result.rows[0];
      const summary = first ? await fetchDetail(kind, first.id) : null;
      if (issue !== sequence || !panel.isConnected) return;
      activeKind = kind;
      rows = more ? [...rows, ...result.rows] : result.rows;
      next = result.next;
      if (!rows.length) {
        panel.innerHTML = '<div class="text-panel">' + status('There are no saved summaries for this period.') + '</div>';
        return;
      }
      if (!more) {
        selected = String(first.id);
        panel.innerHTML = `<div class="summary-message"></div>
          <div class="workspace summaries-workspace"><div class="timeline"><div class="entry-list"></div></div>
          <div class="summary-detail">${detailMarkup(summary, kind)}</div></div>`;
        enter(panel.querySelector('.workspace'));
      }
      renderRows();
      if (more) panel.querySelector('[data-more-summaries]')?.focus({ preventScroll:true });
    } catch (error) {
      if (issue === sequence && panel.isConnected) panel.innerHTML = errorPanel(error, true);
    } finally {
      if (issue === sequence) busy(false);
    }
  }

  panel.addEventListener('click', event => {
    if (panel.getAttribute('aria-busy') === 'true') {
      event.preventDefault();
      return;
    }
    const summary = event.target.closest('[data-summary]');
    if (summary) void open(summary.dataset.summary);
    if (event.target.closest('[data-more-summaries]')) void load(true);
    if (event.target.closest('[data-retry]')) void load();
    if (event.target.closest('[data-summary-back]')) {
      panel.querySelector('.workspace').classList.remove('reading');
      panel.querySelector('[aria-current="true"]')?.focus();
    }
    const link = event.target.closest('[data-from]');
    if (link) {
      archive.from = link.dataset.from;
      archive.to = link.dataset.to;
      archive.year = Number(archive.to.slice(0, 4));
      archive.query = '';
      archive.advanced = { ...defaultFilters };
    }
  });
  bindTabs(region.querySelector('#summary-period'), (value, label) => {
    summaryKind = value;
    panel.setAttribute('aria-labelledby', label);
    void load();
  });
  await load();
}

async function render() {
  const issue = ++tabSequence;
  const page = route();
  archive.mobileReader = false;
  activeChartCleanup?.();
  activeChartCleanup = undefined;
  for (const link of nav.querySelectorAll('a')) {
    if (link.dataset.route === page) link.setAttribute('aria-current','page');
    else link.removeAttribute('aria-current');
  }
  updateIndicator(nav);
  const region = document.createElement('div');
  view.replaceChildren(region);
  window.scrollTo(0, 0);
  enter(region);
  if (!overview) {
    region.innerHTML = status('Opening journal…');
    try { overview = await api('overview'); }
    catch (error) { if (issue === tabSequence) region.innerHTML = errorPanel(error, true); return; }
  }
  if (issue !== tabSequence) return;
  if (page === 'archive') await renderArchive(region);
  if (page === 'summaries') await renderSummaries(region);
  if (page === 'memory') await renderMemory(region, () => { summaryKind = 'daily'; });
  if (page === 'trends') activeChartCleanup = renderTrends(region, overview);
  if (page === 'vocabulary') {
    renderVocabulary(region, overview, day => {
      archive.from = archive.to = day;
      archive.year = Number(day.slice(0, 4));
      archive.query = '';
      archive.advanced = { ...defaultFilters };
    }, word => {
      archive.from = archive.to = '';
      archive.query = word;
      archive.selected = null;
      archive.advanced = { ...defaultFilters };
    });
  }
}

const languageSlot = document.querySelector('#language-slot');
function languageMenu() {
  bindLanguage(languageSlot, currentLanguage(), t('Language'), next => {
    setLanguage(next);
    syncTheme();
    languageMenu();
    languageSlot.querySelector('#language').focus({ preventScroll:true });
    void render();
  });
}

const syncTheme = bindTheme(document.querySelector('#theme'), () => window.dispatchEvent(new Event('journal-theme')));
bindPreferences(document.querySelector('#preferences-trigger'), document.querySelector('#preferences'));
view.addEventListener('click', event => {
  if (!overview && event.target.closest('[data-retry]')) void render();
});
window.addEventListener('resize', () => {
  for (const group of document.querySelectorAll('.segmented')) updateIndicator(group);
});
window.addEventListener('hashchange', () => void render());
window.addEventListener('pageshow', event => { if (event.persisted) location.reload(); });
document.fonts?.ready.then(() => updateIndicator(nav));
languageMenu();
void render();
