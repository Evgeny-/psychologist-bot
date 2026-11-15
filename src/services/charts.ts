import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { Resvg } from '@resvg/resvg-js';
import { InputFile, InputMediaBuilder, type Api } from 'grammy';
import { queries } from '../db/index.js';
import type { MetricsRow } from '../db/queries.js';
import { t } from '../i18n/index.js';
import { shiftLocalDate } from '../utils/date.js';
import type { CommentTarget } from '../utils/telegram.js';
import { logError, logInfo, logWarn } from '../utils/logger.js';

// Bundled font so text renders on headless servers with no system fonts installed.
// DejaVu Sans covers Latin + Cyrillic, which we need for localized legend labels.
// Resolved relative to the compiled module (dist/services/) → repo-root/assets/fonts.
const FONT_PATH = fileURLToPath(new URL('../../assets/fonts/DejaVuSans.ttf', import.meta.url));
const FONT_FAMILY = 'DejaVu Sans';

// resvg does NOT throw on a missing font file — it silently renders text-less output.
// Detect that once so a missing/undeployed font degrades to "no chart" (loudly logged)
// instead of posting a blank, label-less chart while logging success.
const FONT_AVAILABLE = existsSync(FONT_PATH);
if (!FONT_AVAILABLE) {
  logWarn('chart.font.missing', { fontPath: FONT_PATH });
}

const DEFAULT_CHART_DAYS = 30;
/** Weekly letter: one point per 7-day block, about half a year back. */
const TREND_WEEKS = 26;
/** Monthly letter: one point per calendar month, up to two years back. */
const TREND_MONTHS = 24;

type MetricKey = 'mood' | 'anxiety' | 'stress' | 'productivity' | 'routine';

const COLORS: Record<MetricKey, string> = {
  mood: '#2e7d32',
  productivity: '#1565c0',
  routine: '#6a1b9a',
  anxiety: '#ef6c00',
  stress: '#c62828',
};

// Two stacked panels: "positive" metrics read higher = better, "negative" read higher = worse.
// Splitting them keeps each panel's direction consistent, so a rising line means the same thing.
const POSITIVE_KEYS: readonly MetricKey[] = ['mood', 'productivity', 'routine'];
const NEGATIVE_KEYS: readonly MetricKey[] = ['anxiety', 'stress'];
const ALL_KEYS: readonly MetricKey[] = [...POSITIVE_KEYS, ...NEGATIVE_KEYS];

interface DayPoint {
  date: string;
  values: Record<MetricKey, number | null>;
}

/** One x position on a chart: a day, a week or a month. */
interface ChartPoint {
  label: string;
  values: Record<MetricKey, number | null>;
  /** Background band (weekends on the daily chart). */
  shade?: boolean;
}

interface ChartOptions {
  /** Legend entry for the shaded band, when the chart has one. */
  shadeLabel?: string;
}

/** Average all entries for a given day per metric. Days with no data stay null and get no marker. */
function averageByDate(rows: MetricsRow[], dates: string[]): DayPoint[] {
  const acc = new Map<string, Record<MetricKey, number[]>>();
  for (const date of dates) {
    acc.set(date, { mood: [], anxiety: [], stress: [], productivity: [], routine: [] });
  }
  for (const row of rows) {
    const bucket = acc.get(row.date);
    if (!bucket) continue;
    for (const key of ALL_KEYS) {
      const value = row[key];
      if (value !== null && value !== undefined) bucket[key].push(value);
    }
  }
  return dates.map((date) => {
    const bucket = acc.get(date)!;
    const values = {} as Record<MetricKey, number | null>;
    for (const key of ALL_KEYS) {
      const arr = bucket[key];
      values[key] = arr.length ? arr.reduce((sum, v) => sum + v, 0) / arr.length : null;
    }
    return { date, values };
  });
}

function esc(text: string): string {
  return text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

/** Weekend = Saturday/Sunday, computed from the calendar date (timezone-independent). */
function isWeekend(date: string): boolean {
  const [y, m, d] = date.split('-').map(Number);
  const dow = new Date(Date.UTC(y, m - 1, d)).getUTCDay();
  return dow === 0 || dow === 6;
}

interface PanelOptions {
  title: string;
  keys: readonly MetricKey[];
  top: number;
  bottom: number;
  titleY: number;
  legendY: number;
  showXLabels: boolean;
  weekendLabel?: string;
}

function buildSvg(points: ChartPoint[], title: string, options: ChartOptions = {}): string {
  const W = 940;
  const padL = 54;
  const padR = 24;
  const plotW = W - padL - padR;
  const n = points.length;
  const spacing = n > 1 ? plotW / (n - 1) : plotW;
  const strings = t();

  const xAt = (i: number): number => (n <= 1 ? padL + plotW / 2 : padL + (i / (n - 1)) * plotW);

  // Layout: main title, then two stacked panels sharing the x-axis (labels under the lower panel).
  const A_TITLE_Y = 54;
  const A_LEGEND_Y = 76;
  const A_TOP = 90;
  const A_BOTTOM = 272;
  const B_TITLE_Y = 302;
  const B_LEGEND_Y = 324;
  const B_TOP = 338;
  const B_BOTTOM = 520;
  const X_LABEL_Y = B_BOTTOM + 20;
  const H = X_LABEL_Y + 14;

  // Shaded indices (weekends on the daily chart), drawn as background bands in both panels.
  const weekendIdx: number[] = [];
  for (let i = 0; i < n; i++) if (points[i].shade) weekendIdx.push(i);

  // Roughly six labelled ticks; every point when there are few enough to fit.
  const step = n <= 13 ? 1 : Math.max(1, Math.round(n / 6));

  const parts: string[] = [];
  parts.push(
    `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" font-family="${FONT_FAMILY}">`,
  );
  parts.push(`<rect width="${W}" height="${H}" fill="#ffffff"/>`);
  parts.push(`<text x="${padL}" y="30" font-size="20" font-weight="bold" fill="#111827">${esc(title)}</text>`);

  const drawPanel = (opts: PanelOptions): void => {
    const { keys, top, bottom } = opts;
    const panelH = bottom - top;
    const yAt = (v: number): number => top + (1 - v / 10) * panelH;

    // Weekend background bands (drawn first, behind gridlines and series).
    for (const i of weekendIdx) {
      const left = Math.max(padL, xAt(i) - spacing / 2);
      const right = Math.min(padL + plotW, xAt(i) + spacing / 2);
      parts.push(`<rect x="${left.toFixed(1)}" y="${top}" width="${(right - left).toFixed(1)}" height="${panelH}" fill="#eceff3"/>`);
    }

    // Panel title
    parts.push(`<text x="${padL}" y="${opts.titleY}" font-size="13" font-weight="bold" fill="#4b5563">${esc(opts.title)}</text>`);

    // Horizontal gridlines + Y axis labels (0..10)
    for (let v = 0; v <= 10; v += 2) {
      const y = yAt(v);
      parts.push(`<line x1="${padL}" y1="${y.toFixed(1)}" x2="${padL + plotW}" y2="${y.toFixed(1)}" stroke="#e5e7eb" stroke-width="1"/>`);
      parts.push(`<text x="${padL - 10}" y="${(y + 4).toFixed(1)}" font-size="12" fill="#9ca3af" text-anchor="end">${v}</text>`);
    }

    // Vertical gridlines (about every sixth day); x labels only under the lower panel
    for (let i = 0; i < n; i++) {
      if (i % step !== 0 && i !== n - 1) continue;
      // The last point is always labelled; drop a regular tick that would crowd into it.
      if (i !== n - 1 && n - 1 - i < step * 0.6) continue;
      const x = xAt(i);
      parts.push(`<line x1="${x.toFixed(1)}" y1="${top}" x2="${x.toFixed(1)}" y2="${bottom}" stroke="#f3f4f6" stroke-width="1"/>`);
      if (opts.showXLabels) {
        parts.push(`<text x="${x.toFixed(1)}" y="${X_LABEL_Y}" font-size="11" fill="#9ca3af" text-anchor="middle">${esc(points[i].label)}</text>`);
      }
    }

    // Legend (metric swatches, plus an optional weekend swatch)
    let legendX = padL;
    for (const key of keys) {
      const label = strings.metricNames[key];
      parts.push(`<rect x="${legendX.toFixed(1)}" y="${opts.legendY - 11}" width="14" height="14" rx="3" fill="${COLORS[key]}"/>`);
      parts.push(`<text x="${(legendX + 20).toFixed(1)}" y="${opts.legendY}" font-size="14" fill="#374151">${esc(label)}</text>`);
      legendX += 20 + label.length * 8.6 + 24;
    }
    if (opts.weekendLabel) {
      parts.push(`<rect x="${legendX.toFixed(1)}" y="${opts.legendY - 11}" width="14" height="14" rx="3" fill="#eceff3" stroke="#d1d5db" stroke-width="1"/>`);
      parts.push(`<text x="${(legendX + 20).toFixed(1)}" y="${opts.legendY}" font-size="14" fill="#374151">${esc(opts.weekendLabel)}</text>`);
    }

    // Series: connect every recorded value across the calendar timeline. Missing days have no
    // marker, so they remain visible without interrupting the trend line.
    for (const key of keys) {
      const color = COLORS[key];
      const linePoints: string[] = [];
      const markers: string[] = [];
      for (let i = 0; i < n; i++) {
        const value = points[i].values[key];
        if (value === null) continue;
        const x = xAt(i);
        const y = yAt(value);
        linePoints.push(`${x.toFixed(1)},${y.toFixed(1)}`);
        markers.push(`<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="3" fill="${color}"/>`);
      }
      if (linePoints.length >= 2) {
        parts.push(
          `<polyline fill="none" stroke="${color}" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round" points="${linePoints.join(' ')}"/>`,
        );
      }
      parts.push(...markers);
    }

    // Frame (left + bottom)
    parts.push(`<line x1="${padL}" y1="${top}" x2="${padL}" y2="${bottom}" stroke="#d1d5db" stroke-width="1"/>`);
    parts.push(`<line x1="${padL}" y1="${bottom}" x2="${padL + plotW}" y2="${bottom}" stroke="#d1d5db" stroke-width="1"/>`);
  };

  drawPanel({
    title: strings.chartPanelPositive,
    keys: POSITIVE_KEYS,
    top: A_TOP,
    bottom: A_BOTTOM,
    titleY: A_TITLE_Y,
    legendY: A_LEGEND_Y,
    showXLabels: false,
    weekendLabel: options.shadeLabel,
  });
  drawPanel({
    title: strings.chartPanelNegative,
    keys: NEGATIVE_KEYS,
    top: B_TOP,
    bottom: B_BOTTOM,
    titleY: B_TITLE_Y,
    legendY: B_LEGEND_Y,
    showXLabels: true,
  });

  parts.push('</svg>');
  return parts.join('');
}

/**
 * Averages per period as bars, one row per metric.
 *
 * A row each instead of five lines on two panels: with weeks or months on the axis the question
 * is "is my mood going up", and one metric per row answers it at a glance. The latest period is
 * drawn solid and labelled, the earlier ones faded, so this week or this month stands out
 * against what came before. With few periods (months) every bar carries its value.
 */
function buildTrendBarsSvg(points: ChartPoint[], title: string): string {
  const W = 940;
  const padL = 54;
  const padR = 24;
  const plotW = W - padL - padR;
  const n = points.length;
  const slot = plotW / n;
  const barW = Math.min(slot * 0.68, 46);
  const strings = t();
  const labelAll = n <= 12;

  const ROW_PLOT = 70;
  const ROW_GAP = 32; // metric name above each row's plot
  const SECTION_GAP = 30;
  const parts: string[] = [];
  let y = 46;

  const rows: Array<{ key: MetricKey; section?: string }> = [
    { key: 'mood', section: strings.chartPanelPositive },
    { key: 'productivity' },
    { key: 'routine' },
    { key: 'anxiety', section: strings.chartPanelNegative },
    { key: 'stress' },
  ];

  const body: string[] = [];
  let lastBottom = 0;
  for (const row of rows) {
    if (row.section) {
      y += row.key === 'mood' ? 12 : SECTION_GAP;
      body.push(`<text x="${padL}" y="${y}" font-size="13" font-weight="bold" fill="#4b5563">${esc(row.section)}</text>`);
      y += 6;
    }
    const nameY = y + 20;
    const top = y + ROW_GAP;
    const bottom = top + ROW_PLOT;
    const yAt = (v: number): number => bottom - (v / 10) * ROW_PLOT;
    const color = COLORS[row.key];

    body.push(`<rect x="${padL}" y="${nameY - 11}" width="12" height="12" rx="3" fill="${color}"/>`);
    body.push(`<text x="${padL + 18}" y="${nameY}" font-size="14" fill="#374151">${esc(strings.metricNames[row.key])}</text>`);
    for (const v of [0, 5, 10]) {
      const gy = yAt(v);
      body.push(`<line x1="${padL}" y1="${gy.toFixed(1)}" x2="${padL + plotW}" y2="${gy.toFixed(1)}" stroke="${v === 0 ? '#d1d5db' : '#eef0f3'}" stroke-width="1"/>`);
      body.push(`<text x="${padL - 10}" y="${(gy + 4).toFixed(1)}" font-size="11" fill="#9ca3af" text-anchor="end">${v}</text>`);
    }

    for (let i = 0; i < n; i++) {
      const value = points[i].values[row.key];
      if (value === null) continue;
      const cx = padL + slot * (i + 0.5);
      const isLast = i === n - 1;
      const by = yAt(value);
      const h = Math.max(1.5, bottom - by);
      body.push(`<rect x="${(cx - barW / 2).toFixed(1)}" y="${(bottom - h).toFixed(1)}" width="${barW.toFixed(1)}" height="${h.toFixed(1)}" rx="2" fill="${color}" fill-opacity="${isLast ? 1 : 0.4}"/>`);
      if (isLast || labelAll) {
        body.push(`<text x="${cx.toFixed(1)}" y="${(bottom - h - 5).toFixed(1)}" font-size="${isLast ? 13 : 11}" font-weight="${isLast ? 'bold' : 'normal'}" fill="${isLast ? color : '#6b7280'}" text-anchor="middle">${value.toFixed(1)}</text>`);
      }
    }
    lastBottom = bottom;
    y = bottom + 12; // air between one row's baseline and the next metric's name
  }

  // Period labels once, under the last row.
  const step = n <= 13 ? 1 : Math.max(1, Math.round(n / 7));
  const xLabelY = lastBottom + 18;
  for (let i = 0; i < n; i++) {
    if (i % step !== 0 && i !== n - 1) continue;
    if (i !== n - 1 && n - 1 - i < step * 0.6) continue;
    const cx = padL + slot * (i + 0.5);
    const isLast = i === n - 1;
    body.push(`<text x="${cx.toFixed(1)}" y="${xLabelY}" font-size="11" fill="${isLast ? '#111827' : '#9ca3af'}" font-weight="${isLast ? 'bold' : 'normal'}" text-anchor="middle">${esc(points[i].label)}</text>`);
  }

  const H = xLabelY + 14;
  parts.push(`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" font-family="${FONT_FAMILY}">`);
  parts.push(`<rect width="${W}" height="${H}" fill="#ffffff"/>`);
  parts.push(`<text x="${padL}" y="30" font-size="20" font-weight="bold" fill="#111827">${esc(title)}</text>`);
  parts.push(...body, '</svg>');
  return parts.join('');
}

/**
 * Render a PNG line chart of the daily metrics for the `days`-day window ending at `endDate`.
 * Returns null when there is no metric data at all in the window (nothing worth plotting).
 */
export function renderMetricsChart(endDate: string, days: number = DEFAULT_CHART_DAYS): Buffer | null {
  // Without the font, resvg would produce a chart with no readable labels — skip instead.
  if (!FONT_AVAILABLE) {
    logError('chart.render.no_font', new Error('bundled font missing'), { fontPath: FONT_PATH, endDate, days });
    return null;
  }

  const startDate = shiftLocalDate(endDate, -(days - 1));
  const rows = queries.getMetricsByDateRange(startDate, endDate);

  const hasAny = rows.some((row) => ALL_KEYS.some((key) => row[key] !== null && row[key] !== undefined));
  if (!hasAny) return null;

  const dates: string[] = [];
  for (let i = 0; i < days; i++) dates.push(shiftLocalDate(startDate, i));
  const points: ChartPoint[] = averageByDate(rows, dates).map((p) => ({
    label: p.date.slice(5),
    values: p.values,
    shade: isWeekend(p.date),
  }));

  const title = t().chartTitle.replace('{days}', String(days));
  const svg = buildSvg(points, title, { shadeLabel: t().chartWeekend });
  return rasterize(svg, { kind: 'daily', endDate, startDate, days, metricRows: rows.length });
}

function rasterize(svg: string, logFields: Record<string, unknown>): Buffer {
  const start = Date.now();
  const resvg = new Resvg(svg, {
    font: { fontFiles: [FONT_PATH], loadSystemFonts: false, defaultFontFamily: FONT_FAMILY },
    background: '#ffffff',
  });
  const png = resvg.render().asPng();
  logInfo('chart.render.complete', { ...logFields, svgChars: svg.length, pngBytes: png.length, elapsedMs: Date.now() - start });
  return png;
}

export type TrendPeriod = 'week' | 'month';

interface PeriodBucket {
  start: string;
  end: string;
  label: string;
}

/**
 * Period buckets ending at `endDate`, oldest first.
 *
 * Weeks are 7-day blocks counted back from the letter's last day, so the newest point is exactly
 * the week the letter is about, whatever weekday the report runs on. Months are calendar months.
 */
function trendBuckets(period: TrendPeriod, endDate: string, count: number): PeriodBucket[] {
  const buckets: PeriodBucket[] = [];
  if (period === 'week') {
    for (let i = count - 1; i >= 0; i--) {
      const end = shiftLocalDate(endDate, -7 * i);
      const start = shiftLocalDate(end, -6);
      buckets.push({ start, end, label: `${start.slice(8, 10)}.${start.slice(5, 7)}` });
    }
    return buckets;
  }
  const months = t().chartMonthsShort;
  const [y, m] = endDate.split('-').map(Number);
  for (let i = count - 1; i >= 0; i--) {
    const idx = y * 12 + (m - 1) - i;
    const yy = Math.floor(idx / 12);
    const mm = idx % 12;
    const start = `${yy}-${String(mm + 1).padStart(2, '0')}-01`;
    const lastDay = new Date(Date.UTC(yy, mm + 1, 0)).getUTCDate();
    const end = `${yy}-${String(mm + 1).padStart(2, '0')}-${String(lastDay).padStart(2, '0')}`;
    // The year only on January and on the first point, so the axis stays short.
    const label = mm === 0 || i === count - 1 ? `${months[mm]} ${String(yy).slice(2)}` : months[mm];
    buckets.push({ start, end: end > endDate ? endDate : end, label });
  }
  return buckets;
}

/**
 * Mean of the daily means inside each bucket — the same averaging the letters quote, so the
 * number on the chart matches the number in the text. A day with three entries counts once.
 */
function averageBuckets(rows: MetricsRow[], buckets: PeriodBucket[]): ChartPoint[] {
  return buckets.map((b) => {
    const inBucket = rows.filter((r) => r.date >= b.start && r.date <= b.end);
    const dates = [...new Set(inBucket.map((r) => r.date))];
    const days = averageByDate(inBucket, dates);
    const values = {} as Record<MetricKey, number | null>;
    for (const key of ALL_KEYS) {
      const daily = days.map((d) => d.values[key]).filter((v): v is number => v !== null);
      values[key] = daily.length ? daily.reduce((sum, v) => sum + v, 0) / daily.length : null;
    }
    return { label: b.label, values };
  });
}

/**
 * Render a PNG of weekly or monthly averages ending at `endDate`.
 *
 * Leading periods with no metrics at all are trimmed, so a diary that started in March does not
 * draw a year of empty axis. Returns null when fewer than two periods have data — a single point
 * is not a trend.
 */
export function renderTrendChart(period: TrendPeriod, endDate: string): Buffer | null {
  if (!FONT_AVAILABLE) {
    logError('chart.render.no_font', new Error('bundled font missing'), { fontPath: FONT_PATH, endDate, period });
    return null;
  }
  const count = period === 'week' ? TREND_WEEKS : TREND_MONTHS;
  const buckets = trendBuckets(period, endDate, count);
  const rows = queries.getMetricsByDateRange(buckets[0].start, endDate);
  let points = averageBuckets(rows, buckets);

  const hasData = (p: ChartPoint) => ALL_KEYS.some((key) => p.values[key] !== null);
  const first = points.findIndex(hasData);
  if (first < 0) return null;
  points = points.slice(first);
  if (points.filter(hasData).length < 2) return null;
  // The first remaining point always carries its year, even after trimming.
  if (period === 'month' && !/\d/.test(points[0].label)) {
    points[0] = { ...points[0], label: buckets[first].label + ' ' + buckets[first].start.slice(2, 4) };
  }

  const s = t();
  const title = (period === 'week' ? s.chartTrendWeeklyTitle : s.chartTrendMonthlyTitle)
    .replace('{n}', String(points.length));
  const svg = buildTrendBarsSvg(points, title);
  return rasterize(svg, { kind: `trend_${period}`, endDate, periods: points.length, metricRows: rows.length });
}

/**
 * Post the letter's charts under its header: the 30-day daily chart, plus — for a weekly or
 * monthly letter — weekly or monthly averages over the months before it. Two charts go as one
 * album so they sit together under the header instead of as two separate messages.
 * Never throws — a chart failure must not abort the report it accompanies.
 */
export async function sendMetricsChart(
  api: Api,
  target: CommentTarget,
  endDate: string,
  trend?: TrendPeriod,
  days: number = DEFAULT_CHART_DAYS,
): Promise<void> {
  try {
    const s = t();
    const photos: Array<{ png: Buffer; name: string; caption: string }> = [];

    const daily = renderMetricsChart(endDate, days);
    if (daily) {
      const startDate = shiftLocalDate(endDate, -(days - 1));
      photos.push({
        png: daily,
        name: `metrics-${endDate}.png`,
        caption: s.chartCaption.replace('{days}', String(days)).replace('{start}', startDate).replace('{end}', endDate),
      });
    }

    if (trend) {
      try {
        const png = renderTrendChart(trend, endDate);
        if (png) {
          photos.push({
            png,
            name: `trend-${trend}-${endDate}.png`,
            caption: trend === 'week' ? s.chartTrendWeeklyCaption : s.chartTrendMonthlyCaption,
          });
        }
      } catch (err) {
        logError('chart.trend.failed', err, { endDate, trend });
      }
    }

    if (photos.length === 0) {
      logInfo('chart.send.skip_no_data', { endDate, days, trend });
      return;
    }
    if (photos.length === 1) {
      const [only] = photos;
      await api.sendPhoto(target.chatId, new InputFile(only.png, only.name), {
        reply_to_message_id: target.replyToMessageId,
        caption: only.caption,
      });
    } else {
      await api.sendMediaGroup(
        target.chatId,
        photos.map((p) => InputMediaBuilder.photo(new InputFile(p.png, p.name), { caption: p.caption })),
        { reply_to_message_id: target.replyToMessageId },
      );
    }
    logInfo('chart.send.complete', { chatId: target.chatId, endDate, days, trend, photos: photos.length });
  } catch (err) {
    logError('chart.send.failed', err, { endDate, days, trend });
  }
}
