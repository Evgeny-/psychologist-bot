import type { Api } from 'grammy';
import { createLLMProvider, createAllLLMProviders, type ChatMessage } from '../providers/llm/index.js';
import { getChatSystemPrompt } from '../prompts/chat.js';
import { config } from '../config.js';
import { sendRawHtmlMessages, markdownToHtml } from '../utils/telegram.js';
import type { Queries, ThreadMessageRow } from '../db/queries.js';
import { queries } from '../db/index.js';
import { sendAudioReply } from './audio-replies.js';
import { buildSystemPromptWithUserMemory } from './memory-context.js';
import { buildPatternContextBlock } from './patterns.js';
import { t } from '../i18n/index.js';
import { todayLocal } from '../utils/date.js';
import { parseJsonResponse, stripJsonBlock } from '../utils/json.js';
import { logError, logInfo, logWarn } from '../utils/logger.js';

interface ChatResponseEnvelope {
  text?: string;
  reply_audio_requested?: boolean;
}

interface ParsedChatResponse {
  text: string;
  wantsAudioReply: boolean;
  parsedJson: boolean;
}

function parseChatResponse(text: string): ParsedChatResponse {
  const parsed = parseJsonResponse<ChatResponseEnvelope>(text);
  const messageText = typeof parsed?.text === 'string' && parsed.text.trim()
    ? parsed.text.trim()
    : stripJsonBlock(text) || text.trim();

  return {
    text: messageText,
    wantsAudioReply: parsed?.reply_audio_requested === true,
    parsedJson: parsed !== null,
  };
}

export function buildThreadPrompt(
  history: Pick<ThreadMessageRow, 'role' | 'content'>[],
  userMessage: string,
  referenceDate = todayLocal(),
  source: Queries = queries,
): { systemPrompt: string; messages: ChatMessage[] } {
  let systemPrompt = buildSystemPromptWithUserMemory(
    getChatSystemPrompt(config.language),
    referenceDate,
    { includeReferenceDate: true },
    source,
  );
  // Threads are where the deepest work happens — give them the same pattern
  // statistics the daily analysis gets.
  const patternBlock = buildPatternContextBlock(config.language, source);
  if (patternBlock) systemPrompt = `${systemPrompt}\n\n${patternBlock}`;

  const messages: ChatMessage[] = [];
  // A thread under a letter starts with the bot's own text (in compare mode, one per provider).
  // Chat APIs want a user turn first and alternating roles, so open with a stub that says what
  // the thread is, and fold consecutive same-role rows into one turn.
  if (history[0]?.role === 'assistant') {
    messages.push({
      role: 'user',
      content: config.language === 'ru'
        ? '[Тред под твоим письмом. Ниже — его текст, затем мой ответ на него.]'
        : '[Thread under your letter. Its text follows, then my reply to it.]',
    });
  }
  for (const m of [...history.map((h) => ({ role: h.role, content: h.content })), { role: 'user' as const, content: userMessage }]) {
    const last = messages[messages.length - 1];
    if (last && last.role === m.role) last.content += `\n\n${m.content}`;
    else messages.push({ ...m });
  }

  return { systemPrompt, messages };
}

export async function handleThreadReply(
  api: Api,
  chatId: number,
  threadId: number,
  userMessage: string,
  replyToMessageId?: number,
): Promise<void> {
  const history = queries.getThreadMessages(threadId);
  const { systemPrompt, messages } = buildThreadPrompt(history, userMessage);

  queries.insertThreadMessage({
    thread_id: threadId,
    role: 'user',
    content: userMessage,
  });
  logInfo('llm.chat.start', {
    chatId,
    threadId,
    replyToMessageId,
    historyMessages: history.length,
    historyChars: history.reduce((sum, msg) => sum + msg.content.length, 0),
    userChars: userMessage.length,
    systemChars: systemPrompt.length,
    compareMode: config.compareMode,
  });

  if (config.compareMode) {
    await chatCompare(api, chatId, threadId, messages, systemPrompt, replyToMessageId);
    return;
  }

  const llm = createLLMProvider();
  const start = Date.now();
  const result = await llm.chat(messages, systemPrompt);
  const parsedResponse = parseChatResponse(result.text);
  const text = parsedResponse.text;
  if (!parsedResponse.parsedJson) {
    logWarn('llm.chat.parse_fallback', {
      chatId,
      threadId,
      provider: llm.providerName,
      model: llm.modelName,
      outputChars: result.text.length,
    });
  }

  queries.insertThreadMessage({
    thread_id: threadId,
    role: 'assistant',
    content: text,
    llm_provider: llm.providerName,
    llm_model: llm.modelName,
  });

  const costInfo = result.usage ? ` | $${result.usage.costUsd.toFixed(5)}` : '';
  const meta = `<blockquote>${llm.providerName} (${llm.modelName})${costInfo}</blockquote>`;
  const body = markdownToHtml(text);
  await sendRawHtmlMessages(api, chatId, `${meta}\n\n${body}`, replyToMessageId);
  logInfo('llm.chat.complete', {
    chatId,
    threadId,
    replyToMessageId,
    provider: llm.providerName,
    model: llm.modelName,
    elapsedMs: Date.now() - start,
    outputChars: text.length,
    parsedJson: parsedResponse.parsedJson,
    wantsAudioReply: parsedResponse.wantsAudioReply,
    inputTokens: result.usage?.inputTokens,
    outputTokens: result.usage?.outputTokens,
    costUsd: result.usage?.costUsd?.toFixed(5),
  });

  if (parsedResponse.wantsAudioReply) {
    await sendAudioReply(api, chatId, text, replyToMessageId).catch(async (err) => {
      logError('tts.reply.failed', err, { chatId, threadId, replyToMessageId });
      await sendRawHtmlMessages(api, chatId, t().audioReplyUnavailable, replyToMessageId).catch(() => {});
    });
  }
}

async function chatCompare(
  api: Api,
  chatId: number,
  threadId: number,
  messages: ChatMessage[],
  systemPrompt: string,
  replyToMessageId?: number,
): Promise<void> {
  const providers = createAllLLMProviders();

  const results = await Promise.allSettled(
    providers.map(async (llm) => {
      const start = Date.now();
      const result = await llm.chat(messages, systemPrompt);
      const elapsed = ((Date.now() - start) / 1000).toFixed(1);
      return { result, llm, elapsed };
    }),
  );

  let threadSaved = false;
  let audioSent = false;

  for (let i = 0; i < results.length; i++) {
    const settled = results[i];
    const provider = providers[i];
    const label = `${provider.providerName} (${provider.modelName})`;

    if (settled.status === 'fulfilled') {
      const { result, llm, elapsed } = settled.value;
      const parsedResponse = parseChatResponse(result.text);
      const text = parsedResponse.text;
      if (!parsedResponse.parsedJson) {
        logWarn('llm.chat.compare_parse_fallback', {
          chatId,
          threadId,
          provider: llm.providerName,
          model: llm.modelName,
          outputChars: result.text.length,
        });
      }

      // Save first successful provider's response to thread for context continuity
      if (!threadSaved) {
        queries.insertThreadMessage({
          thread_id: threadId,
          role: 'assistant',
          content: text,
          llm_provider: llm.providerName,
          llm_model: llm.modelName,
        });
        threadSaved = true;
      }

      const usage = result.usage
        ? ` | ${result.usage.inputTokens}in/${result.usage.outputTokens}out | $${result.usage.costUsd.toFixed(5)}`
        : '';
      const meta = `<blockquote>${label} | ${elapsed}s${usage}</blockquote>`;
      const body = markdownToHtml(text);
      await sendRawHtmlMessages(api, chatId, `${meta}\n\n${body}`, replyToMessageId);
      logInfo('llm.chat.compare_complete', {
        chatId,
        threadId,
        replyToMessageId,
        provider: llm.providerName,
        model: llm.modelName,
        elapsedSec: elapsed,
        outputChars: text.length,
        parsedJson: parsedResponse.parsedJson,
        wantsAudioReply: parsedResponse.wantsAudioReply,
        inputTokens: result.usage?.inputTokens,
        outputTokens: result.usage?.outputTokens,
        costUsd: result.usage?.costUsd?.toFixed(5),
      });

      if (parsedResponse.wantsAudioReply && !audioSent) {
        await sendAudioReply(api, chatId, text, replyToMessageId).catch(async (err) => {
          logError('tts.reply.failed', err, { chatId, threadId, replyToMessageId });
          await sendRawHtmlMessages(api, chatId, t().audioReplyUnavailable, replyToMessageId).catch(() => {});
        });
        audioSent = true;
      }
    } else {
      const errMsg = settled.reason instanceof Error ? settled.reason.message : String(settled.reason);
      logError('llm.chat.compare_failed', settled.reason, {
        chatId,
        threadId,
        replyToMessageId,
        provider: provider.providerName,
        model: provider.modelName,
      });
      await sendRawHtmlMessages(api, chatId, `<blockquote>${label}</blockquote>\n\nError: ${errMsg}`, replyToMessageId);
    }
  }
}
