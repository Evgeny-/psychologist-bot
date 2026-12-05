import { bindTabs, icon, select, tabs } from './controls.js';
import { count, locale, t } from './i18n.js';
import { api, dateFrom, enter, escape, fmt, pageTitle } from './ui.js';

const periods = [['month','Month'],['year','Year'],['all','All time'],['custom','Custom period']];
const modes = [
  ['spikes','Spikes','Words you used much more in this period than you usually do.'],
  ['fresh','New words','Words that first appeared in your entries in this period.'],
  ['more','More often','Words you use more often than people do in film and TV subtitles.'],
  ['less','Less often','Common words you use less often than people do in subtitles.'],
  ['most','Most used','Your most frequent words in this period.'],
  ['markers','Possible fillers','Filler words and phrases from a fixed list.'],
];
const preferences = { period:'month', month:null, year:null, from:null, to:null, language:'auto', mode:'spikes' };
const pageSize = 12;
const mobile = matchMedia('(max-width: 760px)');

const integer = value => value.toLocaleString(locale());
const decimal = value => value.toLocaleString(locale(), { maximumFractionDigits:value < .01 ? 3 : value < 10 ? 2 : 1 });
const capitalize = text => text.charAt(0).toLocaleUpperCase(locale()) + text.slice(1);

function monthTitle(month, short = false) {
  return capitalize(fmt(month + '-01', { month:short ? 'short' : 'long', ...(short ? {} : { year:'numeric' }) }));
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

function rangeTitle(from, to) {
  if (preferences.period === 'all') return t('All time');
  if (preferences.period === 'year') return t('{year} year', { year:from.slice(0, 4) });
  if (from === to) return monthTitle(from);
  const sameYear = from.slice(0, 4) === to.slice(0, 4);
  return (sameYear ? capitalize(fmt(from + '-01', { month:'long' })) : monthTitle(from)) + ' – ' +
    (sameYear ? fmt(to + '-01', { month:'long', year:'numeric' }) : monthTitle(to));
}

function times(value) {
  if (value === null || value === undefined) return t('new');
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
  const dense = history.length > 18;
  return `<section class="vocab-history" aria-labelledby="usage-title">
    <h3 id="usage-title">${t('Monthly usage')}</h3>
    <p class="vocab-chart-caption" id="vocab-chart-caption">${escape(describe(history[latest]))}</p>
    <div class="vocab-bars${dense ? ' dense' : ''}" role="group" aria-labelledby="usage-title">
      ${history.map((item, index) => {
        const description = escape(describe(item));
        const flag = item.rate === null ? 'missing' : item.rate === 0 ? 'zero' : 'scored';
        const tick = !dense || item.month.endsWith('-01') || index === 0 ?
          (dense ? item.month.slice(0, 4) : monthTitle(item.month, true)) : '';
        return `<button type="button" class="vocab-bar ${flag}" data-vocab-bar aria-label="${description}"
          aria-pressed="${index === latest}" title="${description}">
          <span class="vocab-track"><span style="--level:${100 * (item.rate ?? 0) / max}%"></span></span>
          <span class="vocab-month-tick">${escape(tick)}</span>
        </button>`;
      }).join('')}
    </div>
  </section>`;
}

function readingDetail(result) {
  const rates = [
    ['In this period', result.rate],
    ['Usually', result.usualRate],
    ['In subtitles', result.referenceRate],
  ].filter(([, value]) => value !== null && value !== undefined);
  return `<div class="vocab-detail-head">
      <h2 tabindex="-1">${escape(result.label)}</h2>
      <p>${[result.days ? t('Used on {days}', { days:count('days', result.days) }) : t('Not used in this period.'),
        result.firstUse ? t('first on {date}', { date:fmt(result.firstUse, { day:'numeric', month:'long', year:'numeric' }) }) : '',
      ].filter(Boolean).join(' · ')}</p>
    </div>
    <dl class="vocab-rates">${rates.map(([label, value]) => `<div><dt>${t(label)}</dt><dd>${decimal(value)}</dd></div>`).join('')}</dl>
    <p class="vocab-rate-caption">${t('Per 1,000 words')}</p>
    ${historyMarkup(result.history)}
    ${result.forms.length > 1 ? `<section class="vocab-forms"><h3>${t('Forms in your entries')}</h3><ul>
      ${result.forms.map(({ form, count }) => `<li><span>${escape(form)}</span><b>${integer(count)}</b></li>`).join('')}
      </ul></section>` : ''}
    ${result.examples.length ? `<section class="vocab-contexts"><h3>${t('In your entries')}</h3>
      ${result.examples.map(item => `<blockquote><p>${escape(item.before)}<mark>${escape(item.match)}</mark>${escape(item.after)}</p>
        <a href="#archive" data-vocab-date="${item.date}">${fmt(item.date)}</a></blockquote>`).join('')}
      <a class="route-action" href="#archive" data-vocab-search="${escape(result.forms[0]?.form ?? result.label)}"><span>${t('Find “{word}” in Archive', { word:result.label })}</span>${icon('chevron')}</a>
      </section>` : `<p class="status-text">${t('No examples in this period.')}</p>`}`;
}

const emptyMessages = {
  spikes:'Nothing stands out against your usual entries in this period.',
  fresh:'No new words in this period.',
  more:'No repeatedly used words stand out against the reference in this period.',
  less:'No common reference words meet the less-often threshold in this period.',
  most:'No words in this language for the selected period.',
  markers:'No phrases from the possible-filler list in this period.',
};

function columns(mode) {
  if (mode === 'spikes') return [['Uses', row => integer(row.count)], ['vs. usual', row => `<span class="vocab-ratio">${times(row.usualRatio)}</span>`]];
  if (mode === 'fresh') return [['Uses', row => integer(row.count)], ['First used', row => escape(fmt(row.firstDay, { day:'numeric', month:'short' }))]];
  if (mode === 'more' || mode === 'less') return [['Uses', row => integer(row.count)], ['Per 1,000', row => decimal(row.rate)],
    ['vs. subtitles', row => `<span class="vocab-ratio">${row.ratio === null ? '—' : times(row.ratio)}</span>`]];
  return [['Uses', row => integer(row.count)], ['Per 1,000', row => decimal(row.rate)]];
}

function rowMarkup(row, mode, selected) {
  return `<tr class="${selected === row.key ? 'vocab-active' : ''}"><th scope="row">
      <button type="button" data-vocab-word="${escape(row.key)}" aria-pressed="${selected === row.key}">${escape(row.label)}</button>
    </th>${columns(mode).map(([, cell]) => `<td>${cell(row)}</td>`).join('')}</tr>`;
}

function cloudMarkup(rows) {
  if (rows.length < 6) return '';
  const top = rows.slice(0, 24);
  const order = [...top].sort((a, b) => a.label.localeCompare(b.label, locale()));
  return `<section class="vocab-cloud" aria-labelledby="cloud-title">
    <h3 id="cloud-title">${t('What this period was about')}</h3>
    <ul>${order.map(row => {
      const rank = top.indexOf(row);
      const size = rank < 4 ? 1 : rank < 10 ? 2 : 3;
      return `<li><button type="button" class="size-${size}" data-vocab-cloud="${escape(row.key)}">${escape(row.label)}</button></li>`;
    }).join('')}</ul>
  </section>`;
}

export function renderVocabulary(region, overview, openDate, openSearch) {
  const last = overview.today.slice(0, 7);
  const first = overview.archive.first?.slice(0, 7);
  region.innerHTML = pageTitle(t('Vocabulary'));
  if (!first || first > last) {
    region.insertAdjacentHTML('beforeend', `<section class="text-panel"><p>${t('Add an entry to see your vocabulary.')}</p></section>`);
    return;
  }
  const months = monthsBetween(first, last);
  const years = [...new Set(months.map(month => month.slice(0, 4)))];
  const latestEntry = (overview.archive.last || overview.today).slice(0, 7);
  if (!months.includes(preferences.month)) preferences.month = months.includes(latestEntry) ? latestEntry : last;
  if (!years.includes(preferences.year)) preferences.year = preferences.month.slice(0, 4);
  if (!months.includes(preferences.to)) preferences.to = preferences.month;
  if (!months.includes(preferences.from)) preferences.from = months[Math.min(months.length - 1, months.indexOf(preferences.to) + 2)];

  region.insertAdjacentHTML('beforeend', `<div class="vocab-header">
    <div><h2 id="vocab-title"></h2><p id="vocab-baseline"></p></div>
    <div id="vocab-language-slot">${select('vocab-language',t('Diary language'),[
      ['auto',t('Detect language')],['ru',t('Russian')],['en',t('English')],
    ],preferences.language)}</div>
  </div>
  <div class="vocab-period">
    ${tabs('vocab-period', t('Period'), periods.map(([key, label]) => [key, t(label)]), preferences.period, 'vocab-profile')}
    <div class="vocab-period-controls" id="vocab-period-controls"></div>
  </div>
  <div class="vocab-profile" id="vocab-profile"></div>`);
  const heading = region.querySelector('#vocab-title');
  const baseline = region.querySelector('#vocab-baseline');
  const controls = region.querySelector('#vocab-period-controls');
  const profile = region.querySelector('#vocab-profile');
  let loadId = 0;
  let detailId = 0;
  let report;
  let selected = null;
  let limit = pageSize;
  let detailCache = new Map();

  function range() {
    if (preferences.period === 'year') return [preferences.year + '-01', preferences.year + '-12'];
    if (preferences.period === 'all') return [first, last];
    if (preferences.period === 'custom') return [preferences.from, preferences.to].sort();
    return [preferences.month, preferences.month];
  }

  function stepper(list, value, id, label, options) {
    const index = list.indexOf(value);
    return `<div class="vocab-month-controls">
      <button class="icon-button" type="button" data-vocab-step="1" aria-label="${t('Earlier')}" ${index >= list.length - 1 ? 'disabled' : ''}>${icon('chevron')}</button>
      ${select(id, label, options, value)}
      <button class="icon-button" type="button" data-vocab-step="-1" aria-label="${t('Later')}" ${index <= 0 ? 'disabled' : ''}>${icon('chevron')}</button>
    </div>`;
  }

  function periodControls() {
    const [from, to] = range();
    heading.textContent = rangeTitle(from, to);
    const monthOptions = months.map(month => [month, monthTitle(month)]);
    controls.innerHTML = preferences.period === 'month' ? stepper(months, preferences.month, 'vocab-month', t('Month'), monthOptions)
      : preferences.period === 'year' ? stepper(years, preferences.year, 'vocab-year', t('Year'), years.map(year => [year, year]))
      : preferences.period === 'custom' ? `<div class="vocab-custom">
          <span>${t('From')}</span>${select('vocab-from', t('From'), monthOptions, preferences.from)}
          <span>${t('to')}</span>${select('vocab-to', t('to'), monthOptions, preferences.to)}</div>` : '';
  }

  function availableModes() {
    return modes.filter(([key]) => report.lists[key].length || (key !== 'spikes' && key !== 'fresh'));
  }

  function drawProfile() {
    const { language, words, days, entries, distinct, markerRate } = report;
    const languageLabel = t(language === 'ru' ? 'Russian' : 'English');
    baseline.textContent = words ? [languageLabel, t('{entries} over {days}', {
      entries:count('entries', entries), days:count('days', days),
    })].join(' · ') : languageLabel;
    if (!words) {
      profile.innerHTML = `<section class="text-panel"><p>${t('No words in this language for the selected period.')}</p></section>`;
      return;
    }
    const visible = availableModes();
    if (!visible.some(([key]) => key === preferences.mode)) preferences.mode = visible[0][0];
    const cloud = report.lists.spikes.length ? report.lists.spikes : report.lists.more;
    profile.innerHTML = `<dl class="vocab-stats">
      <div><dt>${t('Words')}</dt><dd>${integer(words)}</dd></div>
      <div><dt>${t('Different words')}</dt><dd>${integer(distinct)}</dd></div>
      <div><dt>${t('Words per entry')}</dt><dd>${integer(Math.round(words / Math.max(1, entries)))}</dd></div>
      <div><dt>${t('Fillers per 1,000 words')}</dt><dd>${decimal(markerRate)}</dd></div>
    </dl>
    ${cloudMarkup(cloud)}
    <div class="vocab-workspace">
      <section class="text-panel vocab-results">
        ${tabs('vocab-mode',t('Vocabulary views'),visible.map(([key,title]) => [key,t(title)]),preferences.mode,'vocab-table-panel')}
        <p class="vocab-mode-caption" id="vocab-mode-caption"></p>
        <div id="vocab-table-panel" role="tabpanel" aria-labelledby="vocab-mode-${preferences.mode}"></div>
      </section>
      <section class="text-panel vocab-detail"></section>
    </div>
    <details class="vocab-method">
      <summary>${t('How words are counted')}</summary>
      <p>${t('The analysis counts your transcripts and written entries. Word forms with a shared stem are counted together. Sounds marked in transcripts, such as [sighs], are left out.')}</p>
      <p>${t('Words you use to give daily scores, such as mood, anxiety, stress, the numbers and “четвёрка”, are left out of every list.')}</p>
      <p>${t('Spikes compare the period with all your other entries. A word needs three uses across two days and at least twice its usual rate. New words had never appeared before the period. Both leave out the most common words of the language.')}</p>
      <p>${t('More often and less often compare you with film and TV subtitles in the same language and show differences of at least 1.5×.')}</p>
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
    profile.querySelector('#vocab-mode-caption').textContent = t(modes.find(([key]) => key === preferences.mode)[2]);
    if (!rows.length) {
      detailId++;
      detail.hidden = true;
      profile.querySelector('.vocab-workspace').classList.add('vocab-full');
      panel.innerHTML = `<p class="status-text">${t(emptyMessages[preferences.mode])}</p>`;
      return;
    }
    profile.querySelector('.vocab-workspace').classList.remove('vocab-full');
    detail.hidden = false;
    selected ??= rows[0].key;
    panel.innerHTML = `<table class="vocab-table">
      <thead><tr><th scope="col">${t(preferences.mode === 'markers' ? 'Expression' : 'Word')}</th>
        ${columns(preferences.mode).map(([label]) => `<th scope="col">${t(label)}</th>`).join('')}</tr></thead>
      <tbody>${rows.slice(0, limit).map(row => rowMarkup(row, preferences.mode, selected)).join('')}</tbody></table>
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
        cache.set(cacheKey, api('vocabulary/term', { from:report.from, to:report.to, language:report.language, kind, key }).catch(error => {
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
      const [from, to] = range();
      const result = await api('vocabulary?' + new URLSearchParams({ from, to, language:preferences.language }));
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

  function update(focus) {
    periodControls();
    if (focus) controls.querySelector('#' + focus)?.focus({ preventScroll:true });
    void load();
  }

  bindTabs(region.querySelector('#vocab-period'), period => {
    preferences.period = period;
    update();
  });
  region.addEventListener('change', event => {
    const { id, value } = event.target;
    if (id === 'vocab-month' && value) preferences.month = value;
    else if (id === 'vocab-year' && value) preferences.year = value;
    else if (id === 'vocab-from' && value) preferences.from = value;
    else if (id === 'vocab-to' && value) preferences.to = value;
    else if (id === 'vocab-language') {
      preferences.language = value;
      void load();
      return;
    } else return;
    update(id);
  });
  region.addEventListener('click', event => {
    const step = event.target.closest('[data-vocab-step]');
    if (step) {
      const shift = Number(step.dataset.vocabStep);
      if (preferences.period === 'month') preferences.month = months[months.indexOf(preferences.month) + shift] ?? preferences.month;
      if (preferences.period === 'year') preferences.year = years[years.indexOf(preferences.year) + shift] ?? preferences.year;
      update();
      return;
    }
    if (profile.getAttribute('aria-busy') === 'true' && profile.contains(event.target)) {
      event.preventDefault();
      return;
    }
    const word = event.target.closest('[data-vocab-word]');
    if (word) void openTerm(word.dataset.vocabWord, true);
    const cloudWord = event.target.closest('[data-vocab-cloud]');
    if (cloudWord) {
      const mode = report.lists.spikes.length ? 'spikes' : 'more';
      const tab = profile.querySelector(`#vocab-mode-${mode}`);
      if (tab.getAttribute('aria-selected') !== 'true') tab.click();
      const position = report.lists[mode].findIndex(row => row.key === cloudWord.dataset.vocabCloud);
      limit = Math.max(pageSize, Math.ceil((position + 1) / pageSize) * pageSize);
      selected = cloudWord.dataset.vocabCloud;
      drawTable();
      void openTerm(selected, true);
      if (!mobile.matches) profile.querySelector('.vocab-workspace').scrollIntoView({ block:'nearest', behavior:'smooth' });
    }
    if (event.target.closest('[data-vocab-more]')) {
      limit += pageSize;
      drawTable();
      profile.querySelector('[data-vocab-more]')?.focus({ preventScroll:true });
    }
    if (event.target.closest('[data-vocab-retry]')) void load();
    const day = event.target.closest('[data-vocab-date]');
    if (day) openDate(day.dataset.vocabDate);
    const search = event.target.closest('[data-vocab-search]');
    if (search) openSearch(search.dataset.vocabSearch);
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
  periodControls();
  void load();
}
