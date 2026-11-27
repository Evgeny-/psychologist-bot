import type { BotLanguage } from '../config.js';
import { CORE_THEMES } from './morning-question-bank.js';
import { MORE_THEMES } from './morning-question-bank-more.js';

/**
 * Morning questions: three questions on one theme, posted at 07:30 to think about on the
 * morning walk. He answers the way he writes anything else — a voice entry in the channel —
 * so the only thing the bot must do beyond posting is recognise that entry as the answer.
 *
 * The bank is hand-written and static on purpose. He asked for questions about life in
 * general, not ones derived from yesterday's entries, and a fixed bank never drifts into
 * the bot's own preoccupations the way a generator does. Ids are stable: the rotation state
 * in the database refers to them, so reword a question in place rather than renumbering.
 */

type Bilingual = { ru: string; en: string };

export interface MorningQuestion {
  id: string;
  text: Bilingual;
  /** One line that gives the question an angle; optional. */
  hint?: Bilingual;
}

export interface MorningTheme {
  id: string;
  title: Bilingual;
  /** Two or three sentences on why the theme is worth a morning. */
  intro: Bilingual;
  questions: MorningQuestion[];
}

export const QUESTIONS_PER_MORNING = 3;

/**
 * The order of the first pass, mixed so that light and deep, method-based and plain, "people"
 * and "self" themes alternate. Later passes follow least-recently-used, so this order mostly
 * persists. Themes missing from the list go last, in bank order.
 */
const THEME_ORDER: string[] = [
  'now', 'world', 'naikan', 'enough', 'rest', 'thought', 'closeness', 'learn', 'miracle', 'time',
  'friends', 'desire', 'examen', 'body', 'humor', 'decade', 'people', 'attention', 'proust', 'fear',
  'together', 'making', 'review', 'joy', 'parentsnow', 'unknown', 'bestself', 'roots', 'confidence', 'alone',
  'meaning', 'work', 'stories', 'feelings', 'speech', 'money', 'abroad', 'lovemap', 'play', 'adult',
  'gratitude', 'character', 'childhood', 'success', 'helping', 'fearset', 'self', 'decide', 'values', 'forgive',
  'home', 'roles', 'faith', 'selfimage', 'change', 'compass', 'parent', 'anger', 'past', 'finite',
];

function orderThemes(themes: MorningTheme[]): MorningTheme[] {
  const rank = (id: string) => {
    const i = THEME_ORDER.indexOf(id);
    return i < 0 ? THEME_ORDER.length : i;
  };
  return themes
    .map((t, i) => ({ t, i }))
    .sort((a, b) => rank(a.t.id) - rank(b.t.id) || a.i - b.i)
    .map(({ t }) => t);
}

export const MORNING_THEMES: MorningTheme[] = orderThemes([...CORE_THEMES, ...MORE_THEMES]);

export interface MorningSelection {
  theme: MorningTheme;
  questions: MorningQuestion[];
}

/**
 * Pick the next morning's theme and questions from what was already sent.
 *
 * Rotation is by question, not by theme: every question is asked once before any is asked
 * again. Among the themes that still hold unasked questions, the one sent longest ago (or
 * never) goes next, ties broken by bank order — so the first pass walks the bank in order,
 * and the second half of each theme comes round after every theme has had its first.
 *
 * `history` is in sending order; ids the bank no longer knows are ignored.
 */
export function selectMorningQuestions(
  history: { theme_id: string; question_ids: string[] }[],
  themes: MorningTheme[] = MORNING_THEMES,
  perMorning: number = QUESTIONS_PER_MORNING,
): MorningSelection {
  const timesAsked = new Map<string, number>();
  for (const theme of themes) for (const q of theme.questions) timesAsked.set(q.id, 0);
  const lastThemeUse = new Map<string, number>();
  history.forEach((row, i) => {
    lastThemeUse.set(row.theme_id, i);
    for (const id of row.question_ids) {
      const n = timesAsked.get(id);
      if (n !== undefined) timesAsked.set(id, n + 1);
    }
  });

  const round = Math.min(...timesAsked.values());
  const fresh = (q: MorningQuestion) => timesAsked.get(q.id) === round;

  let best: MorningTheme | null = null;
  let bestLast = Infinity;
  for (const theme of themes) {
    if (!theme.questions.some(fresh)) continue;
    const last = lastThemeUse.get(theme.id) ?? -1;
    if (last < bestLast) {
      best = theme;
      bestLast = last;
    }
  }
  // Unreachable while the bank is non-empty: some question always sits at the minimum.
  const theme = best ?? themes[0];

  const byFreshness = [...theme.questions].sort(
    (a, b) => (timesAsked.get(a.id)! - timesAsked.get(b.id)!)
      || theme.questions.indexOf(a) - theme.questions.indexOf(b),
  );
  return { theme, questions: byFreshness.slice(0, perMorning) };
}

/** The post itself, as Telegram HTML. Strings are the bank's own, so no escaping is needed beyond `&<>`. */
export function formatMorningQuestions(
  selection: MorningSelection,
  lang: BotLanguage,
  headerTemplate: string,
  footer: string,
): string {
  const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const lines: string[] = [
    `<b>${esc(headerTemplate.replace('{theme}', selection.theme.title[lang]))}</b>`,
    '',
    `<i>${esc(selection.theme.intro[lang])}</i>`,
  ];
  selection.questions.forEach((q, i) => {
    lines.push('', `<b>${i + 1}.</b> ${esc(q.text[lang])}`);
    if (q.hint) lines.push(`<i>${esc(q.hint[lang])}</i>`);
  });
  lines.push('', esc(footer));
  return lines.join('\n');
}

/** Plain-text questions for the analysis context: what he may be answering today. */
export function formatMorningQuestionsPlain(selection: MorningSelection, lang: BotLanguage): string {
  return selection.questions.map((q, i) => `${i + 1}. ${q.text[lang]}`).join('\n');
}

export function findTheme(themeId: string, themes: MorningTheme[] = MORNING_THEMES): MorningTheme | undefined {
  return themes.find((t) => t.id === themeId);
}
