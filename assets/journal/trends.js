import { api, dateFrom, enter, escape, fmt, pageTitle, plusDays } from './ui.js';
import { count, locale, t } from './i18n.js';
import { bindTabs, checkbox, select, tabs } from './controls.js';

const series = [
  ['mood','Mood'], ['productivity','Productivity'], ['routine','Routine'],
  ['anxiety','Anxiety'], ['stress','Stress'],
];
const names = Object.fromEntries(series);
const ranges = [['30','30 days'],['90','90 days'],['365','1 year'],['all','All time']];
const groups = { day:'Daily', week:'Weekly', month:'Monthly' };
const autoGroup = { 30:'day', 90:'day', 365:'week', all:'month' };
const movingWindow = { day:7, week:28, month:90 };
const dayMs = 86_400_000;

const preferences = { range:'30', group:'auto', trend:false, compare:false, metric:'mood', valuesOpen:false };

function makeBuckets(start, end, group, scores) {
  const values = new Map(scores.map(row => [row.date, row]));
  const span = movingWindow[group];
  const base = plusDays(start, 1 - span);
  const dailyRows = new Array(Math.round((dateFrom(end) - dateFrom(base)) / dayMs) + 1);
  const dateIndex = date => Math.round((dateFrom(date) - dateFrom(base)) / dayMs);
  for (const [date, row] of values) {
    const index = dateIndex(date);
    if (index >= 0 && index < dailyRows.length) dailyRows[index] = row;
  }

  const prefix = new Map(series.map(([key]) => {
    const sum = new Float64Array(dailyRows.length + 1);
    const count = new Uint32Array(dailyRows.length + 1);
    for (let i = 0; i < dailyRows.length; i++) {
      const value = dailyRows[i]?.[key];
      sum[i + 1] = sum[i] + (value ?? 0);
      count[i + 1] = count[i] + (value == null ? 0 : 1);
    }
    return [key, { sum, count }];
  }));

  const buckets = [];
  let previousKey;
  for (let date = start; date <= end; date = plusDays(date, 1)) {
    const key = group === 'month' ? date.slice(0, 7) : group === 'week'
      ? plusDays(date, -((dateFrom(date).getUTCDay() + 6) % 7)) : date;
    if (key !== previousKey) {
      buckets.push({ first:date, last:date, daysScored:0, metrics:{} });
      previousKey = key;
    }
    const bucket = buckets.at(-1);
    bucket.last = date;
    if (values.has(date)) bucket.daysScored++;
  }
  for (const bucket of buckets) {
    const first = dateIndex(bucket.first);
    const end = dateIndex(bucket.last) + 1;
    const window = end - span;
    for (const [key] of series) {
      const { sum, count } = prefix.get(key);
      const n = count[end] - count[first];
      const trailing = count[end] - count[window];
      bucket.metrics[key] = {
        value:n ? (sum[end] - sum[first]) / n : null,
        count:n,
        trend:n && trailing >= 2 ? (sum[end] - sum[window]) / trailing : null,
      };
    }
  }
  return { group, start, end, span, buckets, daysScored:buckets.reduce((sum, item) => sum + item.daysScored, 0) };
}

const numberLabel = value => value == null ? '—' : value.toLocaleString(locale(), {
  minimumFractionDigits:1, maximumFractionDigits:1,
});
const chartInset = { left:31, right:14, top:13, bottom:32 };
const dashStyles = [[], [6,4], [2,4], [11,5], [8,4,2,4]];
const chartRange = (start, end) => new Intl.DateTimeFormat(locale(), {
  day:'numeric', month:'short', year:'numeric', timeZone:'UTC',
}).formatRangeToParts(dateFrom(start), dateFrom(end)).map(part =>
  part.type === 'literal' && locale() === 'ru-RU' ? part.value.replace(/\s*г\./g, '') : part.value,
).join('');

function average(model, key) {
  let total = 0;
  let days = 0;
  for (const bucket of model.buckets) {
    const { value, count } = bucket.metrics[key];
    total += (value ?? 0) * count;
    days += count;
  }
  return days ? total / days : null;
}

function metricCards(model) {
  return `<div class="trend-metrics" role="group" aria-label="${t('Metric')}">${series.map(([key,label]) =>
    `<button class="trend-metric" style="--series:var(--chart-${key})" type="button" data-focus-metric="${key}"
      aria-pressed="${preferences.metric === key}">
      <span class="trend-metric-name"><span class="metric-dot" aria-hidden="true"></span>${t(label)}</span>
      <span class="trend-metric-average">${numberLabel(average(model,key))}</span>
    </button>`).join('')}</div>`;
}

function valueTable(model) {
  const headers = series.map(([, title]) => `<th scope="col">${t(title)}</th>`).join('');
  const rows = model.buckets.filter(bucket => bucket.daysScored).slice().reverse().map(bucket => {
    const cells = series.map(([key]) => {
      const metric = bucket.metrics[key];
      const count = model.group !== 'day' && metric.value !== null ? ` <span class="muted">(${t('{days}d', {days:metric.count})})</span>` : '';
      return `<td>${numberLabel(metric.value)}${count}</td>`;
    }).join('');
    return `<tr><th scope="row">${chartRange(bucket.first, bucket.last)}</th>${cells}</tr>`;
  }).join('');
  return `<details class="values" id="chart-values" ${preferences.valuesOpen ? 'open' : ''}>
    <summary>${t('View values')}</summary><div class="values-scroll"><table>
      <caption class="visually-hidden">${t('Recorded scores. Parentheses show scored days for each metric.')}</caption>
      <thead><tr><th scope="col">${t('Date')}</th>${headers}</tr></thead><tbody>${rows}</tbody>
    </table></div></details>`;
}

function visibleMetrics() {
  const focus = preferences.metric;
  return preferences.compare ? [focus, ...series.map(([key]) => key).filter(key => key !== focus)] : [focus];
}

function tooltipMarkup(bucket, model, visible) {
  const title = `<h3>${chartRange(bucket.first, bucket.last)}</h3>`;
  const coverage = model.group === 'day' ? '' : `<p class="tooltip-coverage">${count('scored', bucket.daysScored)}</p>`;
  return title + coverage + visible.map(key => {
    const { value, count, trend } = bucket.metrics[key];
    if (value === null) return '';
    const suffix = model.group !== 'day' ? ` <span class="muted">(${t('{days}d', {days:count})})</span>` : '';
    const average = preferences.trend && key === preferences.metric && trend !== null ?
      `<p class="tooltip-coverage">${t('{days}-day avg. {value}', { days:model.span, value:numberLabel(trend) })}</p>` : '';
    return `<div class="tooltip-row">
      <span><i class="marker" style="background:var(--chart-${key})"></i>${t(names[key])}</span>
      <span class="tooltip-value">${numberLabel(value)}${suffix}</span>
    </div>${average}`;
  }).join('');
}

// Axis labels sit on calendar boundaries: Mondays for a month of days, the 1st and 15th for longer
// daily ranges, and month starts for weekly and monthly points. The year appears in January and at the start.
function axisTicks({ buckets, group }) {
  const month = (iso, year) => fmt(iso, year ? { month:'short', year:'numeric' } : { month:'short' });
  const ticks = [];
  buckets.forEach((bucket, index) => {
    const { first, last } = bucket;
    if (group === 'day') {
      const day = first.slice(8);
      const show = buckets.length <= 45 ? dateFrom(first).getUTCDay() === 1 : day === '01' || day === '15';
      if (show) ticks.push({ index, label:fmt(first, { day:'numeric', month:'short' }) });
      return;
    }
    const start = group === 'month' ? first.slice(0, 8) + '01' : first.slice(8) === '01' ? first : last.slice(0, 7) !== first.slice(0, 7) ? last.slice(0, 8) + '01' : null;
    if (!start) return;
    ticks.push({ index, label:month(start, start.slice(5, 7) === '01' || !ticks.length) });
  });
  return ticks;
}

function trace(ctx, points) {
  ctx.beginPath();
  ctx.moveTo(points[0].x, points[0].y);
  for (let index = 1; index < points.length; index++) ctx.lineTo(points[index].x, points[index].y);
}

function drawChart(canvas, model, cursor) {
  const ratio = window.devicePixelRatio || 1;
  const w = canvas.clientWidth;
  const h = canvas.clientHeight;
  const { buckets, group } = model;
  const css = getComputedStyle(document.documentElement);
  const colorOf = name => css.getPropertyValue('--' + name).trim();
  const { left, top } = chartInset;
  const right = w - chartInset.right;
  const bottom = h - chartInset.bottom;
  const x = index => buckets.length === 1 ? (right + left) / 2 : left + (right - left) * index / (buckets.length - 1);
  const y = value => bottom - (bottom - top) * value / 10;
  canvas.width = Math.round(w * ratio);
  canvas.height = Math.round(h * ratio);
  const ctx = canvas.getContext('2d');
  ctx.scale(ratio, ratio);
  ctx.font = '11px Geist, system-ui, sans-serif';
  ctx.textAlign = 'right';
  ctx.lineWidth = 1;
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  for (const value of [0,2,4,6,8,10]) {
    const yy = y(value);
    ctx.strokeStyle = colorOf('chart-grid');
    ctx.fillStyle = colorOf('muted');
    ctx.beginPath();
    ctx.moveTo(left, yy);
    ctx.lineTo(right, yy);
    ctx.stroke();
    ctx.fillText(String(value), left - 9, yy + 3);
  }

  const visible = visibleMetrics();
  const points = (key, field) => buckets.flatMap((bucket, index) => {
    const value = bucket.metrics[key][field];
    return value === null ? [] : [{ x:x(index), y:y(value) }];
  });
  const primary = visible[0];
  const focus = points(primary, 'value');
  if (visible.length === 1 && focus.length > 1) {
    const fill = ctx.createLinearGradient(0, top, 0, bottom);
    fill.addColorStop(0, colorOf('chart-area'));
    fill.addColorStop(1, colorOf('chart-area-end'));
    trace(ctx, focus);
    ctx.lineTo(focus.at(-1).x, bottom);
    ctx.lineTo(focus[0].x, bottom);
    ctx.closePath();
    ctx.fillStyle = fill;
    ctx.fill();
  }
  for (const key of visible.slice().reverse()) {
    const samples = key === primary ? focus : points(key, 'value');
    if (!samples.length) continue;
    const seriesIndex = series.findIndex(([metric]) => key === metric);
    ctx.strokeStyle = ctx.fillStyle = colorOf('chart-' + key);
    ctx.lineWidth = key === primary ? 2.45 : 1.65;
    ctx.globalAlpha = key === primary ? (preferences.trend ? .66 : 1) : .78;
    ctx.setLineDash(key === primary ? [] : dashStyles[seriesIndex] || []);
    if (samples.length > 1) { trace(ctx, samples); ctx.stroke(); }
    if (samples.length === 1 || key === primary && samples.length <= 31) {
      for (const point of samples) {
        ctx.beginPath();
        ctx.arc(point.x, point.y, 2.4, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }
  ctx.globalAlpha = 1;
  ctx.setLineDash([]);
  if (preferences.trend) {
    const average = points(primary, 'trend');
    if (average.length > 1) {
      trace(ctx, average);
      ctx.strokeStyle = colorOf('panel');
      ctx.lineWidth = 5.5;
      ctx.stroke();
      ctx.strokeStyle = colorOf('chart-trend');
      ctx.lineWidth = 2.65;
      ctx.setLineDash([6,5]);
      ctx.stroke();
      ctx.setLineDash([]);
    }
  }

  if (cursor !== null) {
    const cursorX = x(cursor);
    ctx.strokeStyle = colorOf('chart-cursor');
    ctx.lineWidth = 1;
    ctx.setLineDash([3,4]);
    ctx.beginPath();
    ctx.moveTo(cursorX, top);
    ctx.lineTo(cursorX, bottom);
    ctx.stroke();
    ctx.setLineDash([]);
    for (const key of visible) {
      const value = buckets[cursor].metrics[key].value;
      if (value === null) continue;
      ctx.fillStyle = colorOf('chart-' + key);
      ctx.strokeStyle = colorOf('panel');
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(cursorX, y(value), key === primary ? 5 : 3.8, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
  }

  ctx.fillStyle = colorOf('muted');
  ctx.strokeStyle = colorOf('chart-grid');
  ctx.textAlign = 'center';
  let lastEdge = -Infinity;
  for (const tick of axisTicks(model)) {
    const width = ctx.measureText(tick.label).width;
    const center = Math.max(left + width / 2, Math.min(right - width / 2, x(tick.index)));
    if (center - width / 2 < lastEdge + 14) continue;
    lastEdge = center + width / 2;
    ctx.beginPath();
    ctx.moveTo(x(tick.index), bottom);
    ctx.lineTo(x(tick.index), bottom + 4);
    ctx.stroke();
    ctx.fillText(tick.label, center, h - 9);
  }
  const tooltip = canvas.parentElement.querySelector('.chart-tooltip');
  tooltip.hidden = cursor === null;
  if (cursor !== null) {
    tooltip.innerHTML = tooltipMarkup(buckets[cursor], model, visible);
    const cursorX = x(cursor);
    const width = tooltip.offsetWidth;
    const ideal = cursorX + 13 + width > w ? cursorX - width - 13 : cursorX + 13;
    tooltip.style.left = Math.max(2, Math.min(w - width - 2, ideal)) + 'px';
  }
}

export function renderTrends(region, overview) {
  region.innerHTML = pageTitle(t('Trends')) + `
    <div class="trend-header">
      <div><h2 id="trend-dates"></h2><p id="trend-coverage"></p></div>
      ${tabs('trend-range', t('Time range'), ranges.map(([key,label]) => [key,t(label)]), preferences.range, 'trend-contents')}
    </div>
    <div id="trend-contents" role="tabpanel" aria-labelledby="trend-range-${preferences.range}"></div>`;
  const content = region.querySelector('#trend-contents');
  const dates = region.querySelector('#trend-dates');
  const coverage = region.querySelector('#trend-coverage');
  let scoreData;
  let model;
  let inspectable = [];
  let cursor = null;
  let pin = false;

  function draw() {
    const canvas = content.querySelector('canvas');
    if (canvas && model) drawChart(canvas, model, cursor);
  }

  function resetCursor() {
    cursor = null;
    pin = false;
  }

  function setCursor(index, announce) {
    if (!inspectable.length) return;
    if (index !== cursor) {
      cursor = index;
      draw();
    }
    if (announce) {
      const tooltip = content.querySelector('.chart-tooltip');
      content.querySelector('#chart-announcement').textContent = tooltip.innerText.replace(/\s*\n\s*/g, ' · ');
    }
  }

  function bindCanvas(canvas) {
    const indexAt = event => {
      const box = canvas.getBoundingClientRect();
      const usable = box.width - chartInset.left - chartInset.right;
      const index = (event.clientX - box.left - chartInset.left) / usable * (model.buckets.length - 1);
      return inspectable.reduce((best, candidate) => Math.abs(candidate - index) < Math.abs(best - index) ? candidate : best);
    };
    canvas.addEventListener('pointermove', event => {
      if (!pin && event.pointerType !== 'touch') setCursor(indexAt(event), false);
    });
    canvas.addEventListener('pointerleave', () => { if (!pin) { resetCursor(); draw(); } });
    canvas.addEventListener('click', event => {
      const index = indexAt(event);
      if (pin && index === cursor) { resetCursor(); draw(); return; }
      pin = true;
      setCursor(index, true);
    });
    canvas.addEventListener('keydown', event => {
      if (event.key === 'Escape') { resetCursor(); draw(); return; }
      const position = cursor === null ? inspectable.length : inspectable.indexOf(cursor);
      const next = { ArrowLeft:position - 1, ArrowRight:position + 1, Home:0, End:inspectable.length - 1 }[event.key];
      if (next === undefined) return;
      event.preventDefault();
      pin = true;
      setCursor(inspectable[Math.max(0, Math.min(inspectable.length - 1, next))], true);
    });
  }

  function drawContent(animate = false) {
    if (!region.isConnected || !scoreData) return;
    const group = preferences.group === 'auto' ? autoGroup[preferences.range] : preferences.group;
    const start = preferences.range === 'all' ? overview.firstMetric : plusDays(overview.today, 1 - Number(preferences.range));
    resetCursor();
    dates.textContent = start ? chartRange(start, overview.today) : t('Trends');
    if (!start || !scoreData.some(row => row.date >= start && row.date <= overview.today)) {
      coverage.textContent = '';
      content.innerHTML = `<section class="text-panel"><h2>${t('No scores in this range')}</h2></section>`;
      return;
    }
    model = makeBuckets(start, overview.today, group, scoreData);
    coverage.textContent = t('Period averages · {coverage}', { coverage:count('scored', model.daysScored) });
    const choices = [
      ['auto',t('Automatic · {group}', {group:t(groups[autoGroup[preferences.range]])})],
      ...Object.entries(groups).map(([key,label]) => [key,t(label)]),
    ];
    const keys = visibleMetrics();
    inspectable = model.buckets.flatMap((bucket, index) => keys.some(key => bucket.metrics[key].value !== null) ? [index] : []);
    const title = t(names[preferences.metric]);
    const trendInView = preferences.trend && model.buckets.filter(bucket => bucket.metrics[preferences.metric].trend !== null).length > 1;
    content.innerHTML = `${metricCards(model)}
      <section class="chart-panel" aria-labelledby="trend-metric-title">
        <div class="trend-toolbar">
          <h2 id="trend-metric-title">${title}</h2>
          <div class="trend-options">
            <label class="trend-group"><span>${t('Group by')}</span>${select('group',t('Group by'),choices,preferences.group)}</label>
            ${checkbox('moving-average', t('Moving average'), preferences.trend)}
            ${checkbox('compare-metrics', t('Compare metrics'), preferences.compare)}
          </div>
        </div>
        ${inspectable.length ? `
          <p id="chart-instructions" class="visually-hidden">${t('Hover or tap for scores. Use arrow keys to inspect dates. Press Escape to close.')}</p>
          <div class="chart-plot"><canvas tabindex="0" role="img" aria-label="${t('{title} chart', {title})}" aria-describedby="chart-instructions"></canvas>
            <div class="chart-tooltip" hidden></div></div>
          ${trendInView ? `<div class="trend-footer"><span class="average-key">${t('{days}-day moving average', {days:model.span})}</span></div>` : ''}
          ` : `<p class="chart-empty">${t('No scores in this period.')}</p>`}
      </section>
      ${valueTable(model)}<p class="visually-hidden" id="chart-announcement" role="status"></p>`;
    const canvas = content.querySelector('canvas');
    if (canvas) bindCanvas(canvas);
    content.querySelector('#chart-values').addEventListener('toggle', event => { preferences.valuesOpen = event.currentTarget.open; });
    draw();
    if (animate) enter(content);
  }

  async function load() {
    if (!overview.firstMetric) {
      scoreData = [];
      drawContent();
      return;
    }
    if (!content.firstElementChild) content.innerHTML = `<p class="status-text" role="status">${t('Loading scores…')}</p>`;
    try {
      scoreData = await api('metrics?' + new URLSearchParams({ from:overview.firstMetric, to:overview.today }));
      drawContent(true);
    } catch (error) {
      if (!region.isConnected) return;
      content.innerHTML = `<div class="status-panel"><p role="alert">${escape(error.message)}</p>
        <button type="button" class="quiet-button" data-retry-trends>${t('Try again')}</button></div>`;
    }
  }

  content.addEventListener('click', event => {
    const button = event.target.closest('[data-focus-metric]');
    if (button && preferences.metric !== button.dataset.focusMetric) {
      preferences.metric = button.dataset.focusMetric;
      drawContent(true);
      content.querySelector(`[data-focus-metric="${preferences.metric}"]`)?.focus({ preventScroll:true });
    }
    if (event.target.closest('[data-retry-trends]')) void load();
  });
  content.addEventListener('change', event => {
    const field = event.target;
    if (field.id === 'group') preferences.group = field.value;
    else if (field.id === 'moving-average') preferences.trend = field.checked;
    else if (field.id === 'compare-metrics') preferences.compare = field.checked;
    else return;
    drawContent();
    content.querySelector('#' + field.id)?.focus({ preventScroll:true });
  });
  bindTabs(region.querySelector('#trend-range'), (value, label) => {
    preferences.range = value;
    content.setAttribute('aria-labelledby', label);
    drawContent(true);
  });
  window.addEventListener('resize', draw);
  window.addEventListener('journal-theme', draw);
  document.fonts?.ready.then(draw);
  void load();
  return () => {
    window.removeEventListener('resize', draw);
    window.removeEventListener('journal-theme', draw);
  };
}
