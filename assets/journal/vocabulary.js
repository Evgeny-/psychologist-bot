import { bindTabs, icon, select, tabs } from './controls.js';
import { count, locale, t } from './i18n.js';
import { api, dateFrom, enter, escape, fmt, pageTitle } from './ui.js';

const modes = [['more','More often'],['less','Less often'],['most','Most used'],['markers','Possible fillers']];
const preferences = { month:null, language:'auto', mode:'more' };
const pageSize = 12;
const mobile = matchMedia('(max-width: 760px)');

const integer = value => value.toLocaleString(locale());
const decimal = value => value.toLocaleString(locale(), { maximumFractionDigits:value < .01 ? 3 : 2 });

function monthTitle(month, short = false) {
  const title = fmt(month + '-01', { month:short ? 'short' : 'long', ...(short ? {} : { year:'numeric' }) })
    .replace(/\s+г\.$/u, '');
  return title.charAt(0).toLocaleUpperCase(locale()) + title.slice(1);
}

function monthsBetween(first, last) {
  const date = dateFrom(last + '-01');
  const months = [];
  for (let month = last; month >= first; month = date.toISOString().slice(0, 7)) {
    months.push(month);
    date.setUTCMonth(date.getUTCMonth() - 1);
  }
  return months;
}

function relative(value) {
  if (value === null) return '—';
  if (!value) return '0×';
  return value.toLocaleString(locale(), { maximumSignificantDigits:2 }) + '×';
}

function historyMarkup(history) {
  if (!history.length) return '';
  const max = Math.max(.001, ...history.map(item => item.rate ?? 0));
  const describe = ({ month, rate, count }) => rate === null
    ? t('{month} · No entries in this language', { month:monthTitle(month) })
    : t('{month} · {rate} per 1,000 · {count} uses', {
      month:monthTitle(month), rate:decimal(rate), count:integer(count),
    });
  const latest = history.length - 1;
  return `<section class="vocab-history" aria-labelledby="usage-title">
    <h3 id="usage-title">${t('Monthly usage')}</h3>
    <p class="vocab-chart-caption" id="vocab-chart-caption">${escape(describe(history[latest]))}</p>
    <div class="vocab-bars" role="group" aria-labelledby="usage-title">
      ${history.map((item, index) => {
        const description = escape(describe(item));
        const flag = item.rate === null ? 'missing' : item.rate === 0 ? 'zero' : 'scored';
        return `<button type="button" class="vocab-bar ${flag}" data-vocab-bar aria-label="${description}"
          aria-pressed="${index === latest}" title="${description}">
          <span class="vocab-track"><span style="--level:${100 * (item.rate ?? 0) / max}%"></span></span>
          <span class="vocab-month-tick">${escape(monthTitle(item.month, true))}</span>
        </button>`;
      }).join('')}
    </div>
  </section>`;
}

function readingDetail(result) {
  return `<div class="vocab-detail-head">
      <h2 tabindex="-1">${escape(result.label)}</h2>
      <p>${result.days ? t('Used on {days}', { days:count('days', result.days) }) : t('No uses this month.')}</p>
    </div>
    <dl class="vocab-rates"><div><dt>${t('Your entries')}</dt><dd>${decimal(result.rate)}</dd></div>
      ${result.referenceRate === null ? '' : `<div><dt>${t('Subtitle reference')}</dt><dd>${decimal(result.referenceRate)}</dd></div>`}
    </dl>
    <p class="vocab-rate-caption">${t('Per 1,000 words')}</p>
    ${historyMarkup(result.history)}
    ${result.forms.length > 1 ? `<section class="vocab-forms"><h3>${t('Forms in your entries')}</h3><ul>
      ${result.forms.map(({ form, count }) => `<li><span>${escape(form)}</span><b>${integer(count)}</b></li>`).join('')}
      </ul></section>` : ''}
    ${result.examples.length ? `<section class="vocab-contexts"><h3>${t('In your entries')}</h3>
      ${result.examples.map(item => `<blockquote><p>${escape(item.before)}<mark>${escape(item.match)}</mark>${escape(item.after)}</p>
        <a href="#archive" data-vocab-date="${item.date}">${fmt(item.date)}</a></blockquote>`).join('')}</section>` :
        `<p class="status-text">${t('No examples in this month.')}</p>`}`;
}

const emptyMessages = {
  more:'No repeatedly used words stand out against the reference this month.',
  less:'No common reference words meet the less-often threshold this month.',
  most:'No words in this language for the selected month.',
  markers:'No phrases from the possible-filler list in this month.',
};

function rowMarkup(row, compare, selected) {
  return `<tr class="${selected === row.key ? 'vocab-active' : ''}"><th scope="row">
      <button type="button" data-vocab-word="${escape(row.key)}" aria-pressed="${selected === row.key}">${escape(row.label)}</button>
    </th><td>${integer(row.count)}</td><td>${decimal(row.rate)}</td>
    ${compare ? `<td><span class="vocab-ratio">${relative(row.ratio)}</span></td>` : ''}
  </tr>`;
}

export function renderVocabulary(region, overview, openDate) {
  const last = overview.today.slice(0, 7);
  const first = overview.archive.first?.slice(0, 7);
  region.innerHTML = pageTitle(t('Vocabulary'));
  if (!first || first > last) {
    region.insertAdjacentHTML('beforeend', `<section class="text-panel"><p>${t('Add an entry to see your vocabulary.')}</p></section>`);
    return;
  }
  const months = monthsBetween(first, last);
  const latestEntry = (overview.archive.last || overview.today).slice(0, 7);
  if (!months.includes(preferences.month)) preferences.month = months.includes(latestEntry) ? latestEntry : last;

  region.insertAdjacentHTML('beforeend', `<div class="vocab-header">
    <div><h2 id="vocab-title"></h2><p id="vocab-baseline"></p></div>
    <div class="vocab-controls"><div id="vocab-language-slot">${select('vocab-language',t('Diary language'),[
      ['auto',t('Detect language')],['ru',t('Russian')],['en',t('English')],
    ],preferences.language)}</div>
      <div class="vocab-month-controls"><button class="icon-button" type="button" data-vocab-step="1"
        aria-label="${t('Previous month')}">${icon('chevron')}</button>
      <div id="vocab-month-slot"></div>
      <button class="icon-button" type="button" data-vocab-step="-1" aria-label="${t('Next month')}">${icon('chevron')}</button></div>
    </div>
  </div>
  <div class="vocab-profile" id="vocab-profile"></div>`);
  const heading = region.querySelector('#vocab-title');
  const baseline = region.querySelector('#vocab-baseline');
  const monthSlot = region.querySelector('#vocab-month-slot');
  const profile = region.querySelector('#vocab-profile');
  let loadId = 0;
  let detailId = 0;
  let report;
  let selected = null;
  let limit = pageSize;
  let detailCache = new Map();

  function monthControls() {
    heading.textContent = monthTitle(preferences.month);
    const index = months.indexOf(preferences.month);
    region.querySelector('[data-vocab-step="1"]').disabled = index >= months.length - 1;
    region.querySelector('[data-vocab-step="-1"]').disabled = index === 0;
    monthSlot.innerHTML = select('vocab-month',t('Month'),months.map(month => [month, monthTitle(month)]),preferences.month);
  }

  function drawProfile() {
    const { language, words, days, entries, markerRate } = report;
    const languageLabel = t(language === 'ru' ? 'Russian' : 'English');
    const reference = t('{language} · OpenSubtitles reference', { language:languageLabel });
    baseline.textContent = report.month === last ? t('{reference} · through {date}', {
      reference, date:fmt(overview.today, { day:'numeric', month:'long' }),
    }) : reference;
    if (!words) {
      profile.innerHTML = `<section class="text-panel"><p>${t('No words in this language for the selected month.')}</p></section>`;
      return;
    }
    profile.innerHTML = `<dl class="vocab-stats">
      <div><dt>${t('Words analyzed')}</dt><dd>${integer(words)}</dd></div>
      <div><dt>${t('Entries analyzed')}</dt><dd>${integer(entries)}</dd></div>
      <div><dt>${t('Days with entries')}</dt><dd>${integer(days)}</dd></div>
      <div><dt>${t('Possible fillers per 1,000 words')}</dt><dd>${decimal(markerRate)}</dd></div>
    </dl>
    <div class="vocab-workspace">
      <section class="text-panel vocab-results">
        ${tabs('vocab-mode',t('Vocabulary views'),modes.map(([key,title]) => [key,t(title)]),preferences.mode,'vocab-table-panel')}
        <div id="vocab-table-panel" role="tabpanel" aria-labelledby="vocab-mode-${preferences.mode}"></div>
      </section>
      <section class="text-panel vocab-detail"></section>
    </div>
    <details class="vocab-method">
      <summary>${t('How the comparison works')}</summary>
      <p>${t('The analysis counts your transcripts and written entries. Russian and English use separate subtitle reference counts. Word forms with a shared stem are counted together.')}</p>
      <p>${t('More often requires at least three uses across two or more days. Less often requires the reference to predict at least five uses at your sample size. Both views show differences of at least 1.5× and rank by the strength of the difference.')}</p>
      <p>${t('Possible fillers are matched as words and phrases. Expressions such as “like” and “вот” can have other uses. The examples show what they meant in context.')}</p>
      <a href="https://github.com/hermitdave/FrequencyWords/tree/525f9b560de45753a5ea01069454e72e9aa541c6/content/2018" target="_blank" rel="noopener noreferrer">FrequencyWords · OpenSubtitles 2018</a>
    </details>`;
    bindTabs(profile.querySelector('#vocab-mode'), (mode, label) => {
      if (profile.getAttribute('aria-busy') === 'true') return;
      preferences.mode = mode;
      limit = pageSize;
      selected = null;
      profile.querySelector('#vocab-table-panel').setAttribute('aria-labelledby', label);
      drawTable();
      if (selected) void openTerm(selected);
    });
    drawTable();
    if (selected) void openTerm(selected);
    enter(profile);
  }

  function drawTable() {
    const panel = profile.querySelector('#vocab-table-panel');
    const detail = profile.querySelector('.vocab-detail');
    const rows = report.lists[preferences.mode];
    if (!rows.length) {
      detailId++;
      detail.hidden = true;
      profile.querySelector('.vocab-workspace').classList.add('vocab-full');
      panel.innerHTML = `<p class="status-text">${t(emptyMessages[preferences.mode])}</p>`;
      return;
    }
    profile.querySelector('.vocab-workspace').classList.remove('vocab-full');
    detail.hidden = false;
    const compare = preferences.mode !== 'markers';
    selected ??= rows[0].key;
    panel.innerHTML = `<table class="vocab-table">
      <thead><tr><th scope="col">${t(compare ? 'Word' : 'Expression')}</th><th scope="col">${t('Uses')}</th>
        <th scope="col">${t('Per 1,000')}</th>${compare ? `<th scope="col">${t('vs. subtitles')}</th>` : ''}</tr></thead>
      <tbody>${rows.slice(0, limit).map(row => rowMarkup(row, compare, selected)).join('')}</tbody></table>
      ${rows.length > limit ? `<button class="more" type="button" data-vocab-more>${t('Show more words')}</button>` : ''}`;
  }

  async function openTerm(key, user = false) {
    const issue = ++detailId;
    selected = key;
    const detail = profile.querySelector('.vocab-detail');
    for (const button of profile.querySelectorAll('[data-vocab-word]')) {
      const current = button.dataset.vocabWord === key;
      button.setAttribute('aria-pressed', String(current));
      button.closest('tr').classList.toggle('vocab-active', current);
    }
    const kind = preferences.mode === 'markers' ? 'marker' : 'word';
    const cacheKey = kind + ':' + key;
    const cache = detailCache;
    detail.setAttribute('aria-busy', 'true');
    if (!detail.firstElementChild) detail.innerHTML = `<p class="status-text" role="status">${t('Loading word usage…')}</p>`;
    try {
      if (!cache.has(cacheKey)) {
        cache.set(cacheKey, api('vocabulary/term', { month:report.month, language:report.language, kind, key }).catch(error => {
          cache.delete(cacheKey);
          throw error;
        }));
      }
      const result = await cache.get(cacheKey);
      if (issue !== detailId || !detail.isConnected) return;
      detail.innerHTML = readingDetail(result);
      if (user && mobile.matches) {
        detail.querySelector('h2').focus({ preventScroll:true });
        detail.scrollIntoView({ block:'start' });
      }
    } catch (error) {
      if (issue === detailId && detail.isConnected) detail.innerHTML = `<p class="status-text" role="alert">${escape(error.message)}</p>`;
    } finally {
      if (issue === detailId) detail.removeAttribute('aria-busy');
    }
  }

  async function load() {
    const issue = ++loadId;
    detailId++;
    selected = null;
    limit = pageSize;
    detailCache = new Map();
    profile.setAttribute('aria-busy', 'true');
    if (!report) profile.innerHTML = `<p class="status-text" role="status">${t('Counting words…')}</p>`;
    try {
      const query = new URLSearchParams({ month:preferences.month, language:preferences.language });
      const result = await api('vocabulary?' + query);
      if (issue !== loadId || !region.isConnected) return;
      report = result;
      drawProfile();
    } catch (error) {
      if (issue === loadId && region.isConnected) profile.innerHTML = `<div class="status-panel">
        <p role="alert">${escape(error.message)}</p><button class="quiet-button" type="button" data-vocab-retry>${t('Try again')}</button></div>`;
    } finally {
      if (issue === loadId) profile.removeAttribute('aria-busy');
    }
  }

  function setMonth(value) {
    if (!value || preferences.month === value) return;
    preferences.month = value;
    monthControls();
    void load();
  }

  region.addEventListener('change', event => {
    if (event.target.id === 'vocab-month') {
      setMonth(event.target.value);
      monthSlot.querySelector('#vocab-month')?.focus({ preventScroll:true });
    }
    if (event.target.id === 'vocab-language') {
      preferences.language = event.target.value;
      void load();
    }
  });
  region.addEventListener('click', event => {
    const step = event.target.closest('[data-vocab-step]');
    if (step) setMonth(months[months.indexOf(preferences.month) + Number(step.dataset.vocabStep)]);
    if (profile.getAttribute('aria-busy') === 'true' && profile.contains(event.target)) {
      event.preventDefault();
      return;
    }
    const word = event.target.closest('[data-vocab-word]');
    if (word) void openTerm(word.dataset.vocabWord, true);
    if (event.target.closest('[data-vocab-more]')) {
      limit += pageSize;
      drawTable();
      profile.querySelector('[data-vocab-more]')?.focus({ preventScroll:true });
    }
    if (event.target.closest('[data-vocab-retry]')) void load();
    const day = event.target.closest('[data-vocab-date]');
    if (day) openDate(day.dataset.vocabDate);
    updateBar(event);
  });

  function updateBar(event) {
    const current = event.target.closest('[data-vocab-bar]');
    if (!current) return;
    current.closest('.vocab-history').querySelector('#vocab-chart-caption').textContent = current.getAttribute('aria-label');
    for (const button of current.parentElement.querySelectorAll('button')) button.setAttribute('aria-pressed', String(button === current));
  }
  region.addEventListener('pointerover', updateBar);
  region.addEventListener('focusin', updateBar);
  monthControls();
  void load();
}
