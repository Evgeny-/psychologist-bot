import { api, dateFrom, dateSpan, enter, escape, fmt, head, plusDays } from './ui.js';
import { count, t } from './i18n.js';
import { bindTabs, checkbox, select, tabs } from './controls.js';

const series = [
  ['mood','Mood','accent'], ['productivity','Productivity','slate'], ['routine','Routine','ochre'],
  ['anxiety','Anxiety','plum'], ['stress','Stress','warm'],
];
const panels = [
  ['daily-chart','Mood, productivity and routine',series.slice(0, 3)],
  ['stress-chart','Anxiety and stress',series.slice(3)],
];
const ranges = [['30','30 days'],['90','90 days'],['365','1 year'],['all','All time']];
const groups = { day:'Daily', week:'Weekly', month:'Monthly' };
const autoGroup = { 30:'day', 90:'day', 365:'week', all:'month' };
const movingWindow = { day:7, week:28, month:90 };
const dayMs = 86_400_000;

const preferences = { range:'30', group:'auto', trend:false, hidden:new Set(), valuesOpen:false };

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

function chartPanel([id, title, metrics]) {
  const buttons = metrics.map(([key, name, color]) => `<button class="metric-button" data-metric="${key}"
    aria-pressed="${!preferences.hidden.has(key)}"><i class="marker" style="background:var(--${color})"></i>${t(name)}</button>`).join('');
  return `<section class="chart-panel">
    <div class="section-head"><h2>${t(title)}</h2><span class="meta">0–10</span></div>
    <div class="chart-legend" aria-label="${t('Visible metrics')}">${buttons}</div>
    <div class="chart-plot">
      <canvas id="${id}" tabindex="0" role="img" aria-label="${t('{title} chart', { title:t(title) })}" aria-describedby="chart-instructions"></canvas>
      <div class="chart-tooltip" hidden></div>
    </div>
  </section>`;
}

function valueTable(model) {
  const headers = series.map(([, title]) => `<th scope="col">${t(title)}</th>`).join('');
  const rows = model.buckets.filter(bucket => bucket.daysScored).slice().reverse().map(bucket => {
    const cells = series.map(([key]) => {
      const metric = bucket.metrics[key];
      const count = model.group !== 'day' && metric.value !== null ? ` <span class="muted">(${t('{days}d', {days:metric.count})})</span>` : '';
      return `<td>${metric.value === null ? '—' : metric.value.toFixed(1)}${count}</td>`;
    }).join('');
    return `<tr><th scope="row">${dateSpan(bucket.first, bucket.last)}</th>${cells}</tr>`;
  }).join('');
  return `<details class="values" id="chart-values" ${preferences.valuesOpen ? 'open' : ''}>
    <summary>${t('View values')}</summary><div class="values-scroll"><table>
      <caption class="visually-hidden">${t('Recorded scores. Parentheses show scored days for each metric.')}</caption>
      <thead><tr><th scope="col">${t('Date')}</th>${headers}</tr></thead><tbody>${rows}</tbody>
    </table></div></details>`;
}

function tooltipMarkup(bucket, visible, model) {
  const title = `<h3>${dateSpan(bucket.first, bucket.last)}</h3>`;
  if (!visible.length) return title + `<p class="tooltip-coverage">${t('Select a metric to see scores.')}</p>`;
  if (!visible.some(([key]) => bucket.metrics[key].value !== null)) return title + `<p class="tooltip-coverage">${t('No scores in this period.')}</p>`;
  const coverage = model.group === 'day' ? '' : `<p class="tooltip-coverage">${count('scored', bucket.daysScored)}</p>`;
  return title + coverage + visible.map(([key, name, color]) => {
    const { value, count, trend } = bucket.metrics[key];
    const suffix = model.group !== 'day' && value !== null ? ` <span class="muted">(${t('{days}d', {days:count})})</span>` : '';
    const average = preferences.trend && trend !== null ? `<p class="tooltip-coverage">${t('{days}-day avg. {value}', { days:model.span, value:trend.toFixed(1) })}</p>` : '';
    return `<div class="tooltip-row">
      <span><i class="marker" style="background:var(--${color})"></i>${t(name)}</span>
      <span class="tooltip-value">${value === null ? '—' : value.toFixed(1)}${suffix}</span>
    </div>${average}`;
  }).join('');
}

function paintLine(ctx, points) {
  if (points.length < 2) return;
  ctx.beginPath();
  ctx.moveTo(points[0].x, points[0].y);
  for (const point of points.slice(1)) ctx.lineTo(point.x, point.y);
  ctx.stroke();
}

function drawPanel(panel, canvas, model, cursor, activePanel) {
  const [id, , metrics] = panel;
  const ratio = window.devicePixelRatio || 1;
  const w = canvas.clientWidth;
  const h = canvas.clientHeight;
  const { buckets, group } = model;
  const css = getComputedStyle(document.documentElement);
  const colorOf = name => css.getPropertyValue('--' + name).trim();
  const left = 30;
  const right = w - 12;
  const top = 12;
  const bottom = h - 29;
  const x = index => buckets.length === 1 ? (right + left) / 2 : left + (right - left) * index / (buckets.length - 1);
  const y = value => bottom - (bottom - top) * value / 10;
  canvas.width = Math.round(w * ratio);
  canvas.height = Math.round(h * ratio);
  const ctx = canvas.getContext('2d');
  ctx.scale(ratio, ratio);
  ctx.font = '11px "Geist Mono", ui-monospace, monospace';
  ctx.textAlign = 'right';
  for (const value of [0,2,4,6,8,10]) {
    const yy = y(value);
    ctx.strokeStyle = colorOf('line');
    ctx.fillStyle = colorOf('muted');
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(left, yy);
    ctx.lineTo(right, yy);
    ctx.stroke();
    ctx.fillText(String(value), left - 8, yy + 4);
  }
  const cursorX = cursor === null ? null : x(cursor);
  if (cursorX !== null) {
    ctx.strokeStyle = colorOf('muted');
    ctx.setLineDash([3,3]);
    ctx.beginPath();
    ctx.moveTo(cursorX, top);
    ctx.lineTo(cursorX, bottom);
    ctx.stroke();
    ctx.setLineDash([]);
  }
  const visible = metrics.filter(([key]) => !preferences.hidden.has(key));
  const overlays = [];
  for (const [key,,color] of visible) {
    ctx.strokeStyle = ctx.fillStyle = colorOf(color);
    ctx.lineWidth = 2;
    const records = [];
    const average = [];
    for (const [index, bucket] of buckets.entries()) {
      const { value, trend } = bucket.metrics[key];
      if (value !== null) records.push({ index, x:x(index), y:y(value) });
      if (trend !== null) average.push({ x:x(index), y:y(trend) });
    }
    const showAverage = preferences.trend && average.length >= 2;
    if (showAverage) {
      overlays.push({ color, average });
      ctx.globalAlpha = .38;
    }
    paintLine(ctx, records);
    for (const point of records) {
      ctx.beginPath();
      ctx.arc(point.x, point.y, records.length < 94 ? 2.45 : 1.55, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  // Put the trend above the observations and give each dash a surface-coloured halo.
  ctx.setLineDash([8,5]);
  ctx.lineJoin = 'round';
  for (const { average } of overlays) {
    ctx.strokeStyle = colorOf('panel');
    ctx.lineWidth = 6;
    paintLine(ctx, average);
  }
  for (const { color, average } of overlays) {
    ctx.strokeStyle = colorOf(color);
    ctx.lineWidth = 3.1;
    paintLine(ctx, average);
  }
  ctx.setLineDash([]);
  if (cursor !== null) {
    for (const [key,,color] of visible) {
      const value = buckets[cursor].metrics[key].value;
      if (value === null) continue;
      ctx.fillStyle = colorOf(color);
      ctx.strokeStyle = colorOf('panel');
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(cursorX, y(value), 4.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
  }

  const ticks = Math.min(buckets.length, w < 450 ? 4 : 7);
  ctx.fillStyle = colorOf('muted');
  for (let i = 0; i < ticks; i++) {
    const index = Math.round(i * (buckets.length - 1) / Math.max(ticks - 1, 1));
    ctx.textAlign = i === ticks - 1 ? 'right' : i === 0 ? 'left' : 'center';
    ctx.fillText(fmt(buckets[index].first, group === 'month' ? { month:'short', year:'2-digit' } : { day:'numeric', month:'short' }), x(index), h - 6);
  }

  const tooltip = canvas.parentElement.querySelector('.chart-tooltip');
  tooltip.hidden = cursor === null || activePanel !== id;
  if (!tooltip.hidden) {
    tooltip.innerHTML = tooltipMarkup(buckets[cursor], visible, model);
    const width = tooltip.offsetWidth;
    const ideal = cursorX + 12 + width > w ? cursorX - width - 12 : cursorX + 12;
    tooltip.style.left = Math.max(2, Math.min(w - width - 2, ideal)) + 'px';
  }
}

export function renderTrends(region, overview) {
  region.innerHTML = head(t('Trends'), t('Scores inferred from journal entries')) + `
    <div class="trend-controls">
      ${tabs('trend-range', t('Time range'), ranges.map(([key,label]) => [key,t(label)]), preferences.range, 'trend-contents')}
      <div class="trend-options">
        <label id="group-label" for="group-button">${t('Group by')}</label>
        <span id="group-select"></span>
        ${checkbox('moving-average',t('Moving average'),preferences.trend)}
      </div>
    </div>
    <div id="trend-contents" role="tabpanel" aria-labelledby="trend-range-${preferences.range}"></div>`;
  const content = region.querySelector('#trend-contents');
  const groupSlot = region.querySelector('#group-select');
  let scoreData;
  let model;
  let cursor = null;
  let pin = false;
  let activePanel;

  function groupField() {
    const choices = [
      ['auto', t('Automatic · {group}', {group:t(groups[autoGroup[preferences.range]])})], ...Object.entries(groups).map(([key,label]) => [key,t(label)]),
    ];
    groupSlot.innerHTML = select('group', t('Group by'), choices, preferences.group);
  }

  function draw() {
    for (const panel of panels) {
      const canvas = content.querySelector('#' + panel[0]);
      if (canvas && model) drawPanel(panel, canvas, model, cursor, activePanel);
    }
  }

  function resetCursor() {
    cursor = null;
    activePanel = undefined;
    pin = false;
  }

  function setCursor(canvas, index, announce) {
    const next = Math.min(model.buckets.length - 1, Math.max(0, index));
    if (next !== cursor || activePanel !== canvas.id) {
      cursor = next;
      activePanel = canvas.id;
      draw();
    }
    if (announce) {
      const tooltip = canvas.parentElement.querySelector('.chart-tooltip');
      content.querySelector('#chart-announcement').textContent = tooltip.innerText.replace(/\s*\n\s*/g, ' · ');
    }
  }

  function bindCanvas(canvas) {
    const indexAt = event => {
      const box = canvas.getBoundingClientRect();
      return Math.round((event.clientX - box.left - 30) / (box.width - 42) * (model.buckets.length - 1));
    };
    canvas.addEventListener('pointermove', event => {
      if (!pin && event.pointerType !== 'touch') setCursor(canvas, indexAt(event), false);
    });
    canvas.addEventListener('pointerleave', () => {
      if (!pin) { resetCursor(); draw(); }
    });
    canvas.addEventListener('click', event => {
      const index = Math.max(0, Math.min(model.buckets.length - 1, indexAt(event)));
      if (pin && index === cursor && activePanel === canvas.id) { resetCursor(); draw(); return; }
      pin = true;
      setCursor(canvas, index, true);
    });
    canvas.addEventListener('keydown', event => {
      if (event.key === 'Escape') { resetCursor(); draw(); return; }
      const base = cursor ?? model.buckets.length - 1;
      const index = { ArrowLeft:base - 1, ArrowRight:base + 1, Home:0, End:model.buckets.length - 1 }[event.key];
      if (index === undefined) return;
      event.preventDefault();
      pin = true;
      setCursor(canvas, index, true);
    });
  }

  function renderCharts(animate = false) {
    if (!scoreData || !region.isConnected) return;
    const group = preferences.group === 'auto' ? autoGroup[preferences.range] : preferences.group;
    const start = preferences.range === 'all' ? overview.firstMetric : plusDays(overview.today, 1 - Number(preferences.range));
    resetCursor();
    const empty = !start || !scoreData.some(row => row.date >= start && row.date <= overview.today);
    if (empty) {
      const after = start ? `<p class="meta">${dateSpan(start, overview.today)}</p>` : '';
      content.innerHTML = `<section class="text-panel">${after}<h2>${t('No scores in this range')}</h2></section>`;
      return;
    }
    model = makeBuckets(start, overview.today, group, scoreData);
    content.innerHTML = `<p class="chart-summary"><strong>${dateSpan(start, overview.today)}</strong>
      <span> · ${count('scored', model.daysScored)}</span>
      ${preferences.trend ? `<span class="average-key">${t('{days}-day moving average', {days:model.span})}</span>` : ''}</p>
      <p id="chart-instructions" class="visually-hidden">${t('Hover or tap for scores. Use arrow keys to inspect dates. Press Escape to close.')}</p>
      ${panels.map(chartPanel).join('')}<p class="chart-hint">${t('Hover or tap a date to see scores.')}</p>
      ${valueTable(model)}<p class="visually-hidden" id="chart-announcement" role="status"></p>`;
    for (const canvas of content.querySelectorAll('canvas')) bindCanvas(canvas);
    content.querySelector('#chart-values').addEventListener('toggle', event => { preferences.valuesOpen = event.currentTarget.open; });
    draw();
    if (animate) enter(content);
  }

  async function load() {
    if (!overview.firstMetric) {
      scoreData = [];
      renderCharts();
      return;
    }
    content.innerHTML = `<p class="status-text" role="status">${t('Loading scores…')}</p>`;
    try {
      scoreData = await api('metrics?' + new URLSearchParams({ from:overview.firstMetric, to:overview.today }));
      renderCharts(true);
    } catch (error) {
      if (!region.isConnected) return;
      content.innerHTML = `<div class="status-panel"><p role="alert">${escape(error.message)}</p>
        <button type="button" class="quiet-button" data-retry-trends>${t('Try again')}</button></div>`;
    }
  }

  content.addEventListener('click', event => {
    const button = event.target.closest('[data-metric]');
    if (button) {
      const key = button.dataset.metric;
      if (preferences.hidden.has(key)) preferences.hidden.delete(key);
      else preferences.hidden.add(key);
      button.setAttribute('aria-pressed', String(!preferences.hidden.has(key)));
      draw();
    }
    if (event.target.closest('[data-retry-trends]')) void load();
  });
  groupSlot.addEventListener('change', event => {
    preferences.group = event.target.value;
    renderCharts(true);
  });
  region.querySelector('#moving-average').addEventListener('change', event => {
    preferences.trend = event.currentTarget.checked;
    renderCharts(false);
  });
  bindTabs(region.querySelector('#trend-range'), (value, label) => {
    preferences.range = value;
    content.setAttribute('aria-labelledby', label);
    groupField();
    renderCharts(true);
  });
  groupField();
  window.addEventListener('resize', draw);
  window.addEventListener('journal-theme', draw);
  document.fonts?.ready.then(draw);
  void load();
  return () => {
    window.removeEventListener('resize', draw);
    window.removeEventListener('journal-theme', draw);
  };
}
