import cron from 'node-cron';
import type { Api } from 'grammy';
import { config, EVENING_FROM_HOUR } from '../config.js';
import { queries } from '../db/index.js';
import { t } from '../i18n/index.js';
import { todayLocal } from '../utils/date.js';
import { generateWeeklyReport, generateMonthlyReport } from './reports.js';
import { consolidateDailyMemoryForDate } from './daily-memory.js';
import { sendMorningQuestions, MORNING_QUESTION_COUNT } from './morning-questions.js';
import { logError, logInfo } from '../utils/logger.js';

function daysSinceLastEntry(): number {
  const lastDate = queries.getLastEntryDate();
  if (!lastDate) return 999;
  const today = todayLocal();
  const lastMs = new Date(lastDate + 'T00:00:00').getTime();
  const todayMs = new Date(today + 'T00:00:00').getTime();
  return Math.floor((todayMs - lastMs) / (1000 * 60 * 60 * 24));
}

export function startScheduler(api: Api): void {
  const channelId = config.telegram.channelId;
  const groupId = config.telegram.discussionGroupId;
  const reminderChatId = channelId || groupId;
  const cronOptions = { timezone: config.timezone };

  // One source of truth per job. The startup log used to hand-copy these strings and drifted:
  // it still announced the morning at 08:00 for a release that had already moved it to 07:15,
  // and the log is exactly where you look to check when something fires.
  const SCHEDULE = {
    morningQuestions: config.morningQuestions.cron,
    reminder: '30 20 * * *',
    consolidation: '55 23 * * *',
    weekly: '0 10 * * 1',
    monthly: '0 10 1 * *',
  } as const;

  if (!reminderChatId && !channelId) return;

  // Daily reminder at 20:30 → channel, with discussion group as a fallback.
  if (reminderChatId) {
    cron.schedule(SCHEDULE.reminder, async () => {
      try {
        const today = todayLocal();
        if (queries.hasEntryForDateFromHour(today, EVENING_FROM_HOUR)) {
          logInfo('scheduler.reminder.skip_has_evening_entry', { today, reminderChatId });
          return;
        }

        const days = daysSinceLastEntry();
        const strings = t();
        const streak = queries.getStreak();

        // A day with a morning entry but no evening one is not a missed day, and calling it one
        // reads as the bot not having listened. It is a day that was never summed up — and the
        // metrics only ever come from the summing-up.
        const wroteEarlier = queries.hasEntryForDate(today);

        let message: string;
        if (wroteEarlier) {
          message = strings.reminderEveningPending;
        } else if (days <= 1) {
          message = strings.reminderDay1;
        } else {
          message = strings.reminderDay2plus.replace('{days}', String(days));
        }

        if (streak > 0) {
          message += `\n\n${strings.streakInfo.replace('{streak}', String(streak))}`;
        }

        await api.sendMessage(reminderChatId, `${message}\n\n#bot`);
        logInfo('scheduler.reminder.sent', { today, reminderChatId, daysSinceLastEntry: days, streak });
      } catch (err) {
        logError('scheduler.reminder.failed', err, { reminderChatId });
      }
    }, cronOptions);
  }

  // Nightly memory consolidation at 23:55: rebuild today's day-summary so it also
  // absorbs the thread conversations (the deepest work often happens there).
  cron.schedule(SCHEDULE.consolidation, async () => {
    try {
      const today = todayLocal();
      logInfo('scheduler.daily_memory_consolidation.tick', { today });
      await consolidateDailyMemoryForDate(today);
    } catch (err) {
      logError('scheduler.daily_memory_consolidation.failed', err, {});
    }
  }, cronOptions);

  if (channelId) {
    // Morning questions. Three earlier morning formats — a task for the day, a credit for
    // yesterday, a label to confirm — got no word back and were retired. This one he asked for:
    // questions about life to think over on the morning walk, answered by an ordinary entry.
    if (config.morningQuestions.enabled) {
      cron.schedule(SCHEDULE.morningQuestions, async () => {
        try {
          await sendMorningQuestions(api, channelId);
        } catch (err) {
          logError('scheduler.morning_questions.failed', err, { channelId });
        }
      }, cronOptions);
    }

    // Weekly report: Monday at 10:00 → channel
    cron.schedule(SCHEDULE.weekly, async () => {
      try {
        logInfo('scheduler.weekly.tick', { channelId });
        await generateWeeklyReport(api, channelId);
      } catch (err) {
        logError('scheduler.weekly.failed', err, { channelId });
      }
    }, cronOptions);

    // Monthly report: 1st of month at 10:00 → channel
    cron.schedule(SCHEDULE.monthly, async () => {
      try {
        logInfo('scheduler.monthly.tick', { channelId });
        await generateMonthlyReport(api, channelId);
      } catch (err) {
        logError('scheduler.monthly.failed', err, { channelId });
      }
    }, cronOptions);
  }

  logInfo('scheduler.started', {
    timezone: config.timezone,
    reminderChatId,
    channelId,
    ...SCHEDULE,
    morningQuestionsEnabled: config.morningQuestions.enabled,
    morningQuestionBank: MORNING_QUESTION_COUNT,
  });
}
