import type { Api } from 'grammy';
import { config } from '../config.js';
import type { Queries } from '../db/queries.js';
import { queries } from '../db/index.js';
import { t } from '../i18n/index.js';
import { todayLocal } from '../utils/date.js';
import { postChannelHeader } from '../utils/telegram.js';
import {
  selectMorningQuestions,
  formatMorningQuestions,
  formatMorningQuestionsPlain,
  findTheme,
  MORNING_THEMES,
} from '../prompts/morning-questions.js';
import { logInfo } from '../utils/logger.js';

/**
 * Post the morning questions to the channel. Once a day from the scheduler; `force` (the
 * /questions command) posts the next set even if today already has one.
 *
 * No discussion-group wait: he answers with an ordinary entry, not in the comments, so there
 * is no thread to key anything to. postChannelHeader still adds the #bot tag that keeps the
 * auto-forwarded copy from being analysed as an entry.
 */
export async function sendMorningQuestions(
  api: Api,
  channelId: number,
  options: { force?: boolean } = {},
): Promise<boolean> {
  const today = todayLocal();
  if (!options.force && queries.getMorningQuestionsForDate(today)) {
    logInfo('morning_questions.skip_already_sent', { today });
    return false;
  }

  const selection = selectMorningQuestions(queries.getMorningQuestionHistory());
  const strings = t();
  const html = formatMorningQuestions(selection, config.language, strings.morningQuestionsHeader, strings.morningQuestionsFooter);

  await postChannelHeader(api, channelId, undefined, html);
  queries.insertMorningQuestions({
    date: today,
    theme_id: selection.theme.id,
    question_ids: selection.questions.map((q) => q.id),
  });
  logInfo('morning_questions.sent', {
    today,
    themeId: selection.theme.id,
    questionIds: selection.questions.map((q) => q.id),
    forced: !!options.force,
  });
  return true;
}

/**
 * The block the daily analysis gets when the entry may be answering this morning's questions.
 * Only for entries saved after the post: an entry from before it cannot be an answer.
 */
export function buildMorningQuestionsBlock(date: string, entryCreatedAt: string | undefined, source: Queries = queries): string | null {
  const row = source.getMorningQuestionsForDate(date);
  if (!row) return null;
  if (entryCreatedAt && entryCreatedAt < row.created_at) return null;

  const theme = findTheme(row.theme_id);
  if (!theme) return null;
  const questions = row.question_ids
    .map((id) => theme.questions.find((q) => q.id === id))
    .filter((q): q is NonNullable<typeof q> => !!q);
  if (questions.length === 0) return null;

  const lang = config.language;
  const list = formatMorningQuestionsPlain({ theme, questions }, lang);
  return lang === 'ru'
    ? `[Утренние вопросы, которые ты прислал ему сегодня; тема «${theme.title.ru}»]
${list}
Он попросил эти вопросы сам: думает над ними на утренней прогулке и отвечает обычной записью, без ссылки на вопрос. Если в записи он отвечает на них — прямо или по смыслу, — сделай отклик на ответ центром своего ответа (весомое из остальной записи — здоровье, отношения, деньги — всё равно не теряй). Ему нужен отклик собеседника: скажи его словами, что ты услышал; назови то, что в ответе самое живое, неожиданное или противоречивое; добавь одну мысль, о которой он, похоже, не подумал. Без объявляющих вводных («Один угол…», «Самое сильное здесь…», «Чего ты не тронул…») — просто скажи. Не оценивай ответ и не хвали за «правильность», не превращай размышление в план и задачи, если он сам не просит, не разбирай ответы по пунктам — найди, что их связывает. Вопросы не пересказывай и не задавай заново. Если запись не о них — не упоминай их вовсе.`
    : `[Morning questions you sent them today; theme "${theme.title.en}"]
${list}
They asked for these questions themselves: they think them over on the morning walk and answer with an ordinary entry, without pointing to the question. If the entry answers them — directly or in substance — make your response to the answer the centre of your reply (still do not drop anything weighty from the rest of the entry — health, the relationship, money). They want a conversation partner's response: say in their words what you heard; name what is most alive, unexpected or contradictory in the answer; add one thought they seem not to have considered. No announcing lead-ins ("One angle…", "The strongest thing here…", "What you didn't touch…") — just say it. Do not grade the answer or praise it for being "right", do not turn the reflection into a plan or tasks unless they ask, do not go through the answers point by point — find what connects them. Do not restate the questions or ask them again. If the entry is not about them, do not mention them at all.`;
}

export const MORNING_QUESTION_COUNT = MORNING_THEMES.reduce((n, th) => n + th.questions.length, 0);
