import os from 'node:os';
import { config } from './config.js';
import { createBot } from './bot.js';
import { startConfiguredJournal } from './journal/server.js';
import { startScheduler } from './services/scheduler.js';
import { sendSplitMessages } from './utils/telegram.js';
import { getLogFilePath, logError, logInfo, logWarn } from './utils/logger.js';
import { withRetry } from './utils/retry.js';

function getAsrModel(): string {
  return config.asr.provider === 'elevenlabs' ? config.asr.elevenlabsModel : config.asr.openaiModel;
}

function getLlmModel(): string {
  return config.llm.provider === 'claude' ? config.llm.claudeModel : config.llm.openaiModel;
}

function getTtsModel(): string {
  return config.tts.provider === 'elevenlabs' ? config.tts.elevenlabsModel : config.tts.openaiModel;
}

async function checkElevenLabsQuota(): Promise<string> {
  if (!config.keys.elevenlabs) return 'ElevenLabs: no key';
  try {
    const res = await fetch('https://api.elevenlabs.io/v1/user/subscription', {
      headers: { 'xi-api-key': config.keys.elevenlabs },
    });
    if (!res.ok) return `ElevenLabs: ${res.status}`;
    const data = await res.json() as { character_count?: number; character_limit?: number; tier?: string };
    const used = data.character_count ?? 0;
    const limit = data.character_limit ?? 0;
    const remaining = limit - used;
    return `ElevenLabs: ${remaining.toLocaleString()}/${limit.toLocaleString()} chars (${data.tier})`;
  } catch {
    return 'ElevenLabs: check failed';
  }
}

async function checkOpenAIKey(): Promise<string> {
  if (!config.keys.openai) return 'OpenAI: no key';
  try {
    const res = await fetch('https://api.openai.com/v1/models?limit=1', {
      headers: { Authorization: `Bearer ${config.keys.openai}` },
    });
    return res.ok ? 'OpenAI: key valid' : `OpenAI: ${res.status}`;
  } catch {
    return 'OpenAI: check failed';
  }
}

async function checkAnthropicKey(): Promise<string> {
  if (!config.keys.anthropic) return 'Anthropic: no key';
  try {
    const res = await fetch('https://api.anthropic.com/v1/models?limit=1', {
      headers: { 'x-api-key': config.keys.anthropic, 'anthropic-version': '2023-06-01' },
    });
    return res.ok ? 'Anthropic: key valid' : `Anthropic: ${res.status}`;
  } catch {
    return 'Anthropic: check failed';
  }
}

function getServerInfo(): string {
  const totalMem = os.totalmem();
  const freeMem = os.freemem();
  const usedMem = totalMem - freeMem;
  const fmt = (bytes: number) => `${(bytes / 1024 / 1024).toFixed(0)}MB`;
  const cpus = os.cpus();
  const load = os.loadavg();
  const upDays = (os.uptime() / 86400).toFixed(1);
  return [
    `Server: ${fmt(usedMem)}/${fmt(totalMem)} RAM, ${cpus.length} CPU (${cpus[0].model.trim()})`,
    `Load: ${load.map(l => l.toFixed(2)).join(' ')} | Uptime: ${upDays}d`,
  ].join('\n');
}

async function main() {
  logInfo('app.start', {
    language: config.language,
    asrProvider: config.asr.provider,
    asrModel: getAsrModel(),
    llmProvider: config.llm.provider,
    llmModel: getLlmModel(),
    ttsProvider: config.tts.provider,
    ttsModel: getTtsModel(),
    compareMode: config.compareMode,
    timezone: config.timezone,
    logFilePath: getLogFilePath(),
  });

  const bot = createBot();

  try {
    const me = await withRetry(() => bot.api.getMe(), { retries: 2, delayMs: 1500 });
    logInfo('app.bot_identity', { botId: me.id, username: me.username });
  } catch (err) {
    logWarn('app.bot_identity_unavailable', { error: err });
  }

  // Check API keys in parallel
  const [elevenLabs, openai, anthropic] = await Promise.all([
    checkElevenLabsQuota(),
    checkOpenAIKey(),
    checkAnthropicKey(),
  ]);

  const journal = await startConfiguredJournal();
  startScheduler(bot.api);

  // Startup message goes to discussion group
  const chatId = config.telegram.discussionGroupId || config.telegram.channelId;

  bot.start({
    onStart: async () => {
      logInfo('app.ready', { chatId });

      if (chatId) {
        const lines = [
          '🟢 Bot started',
          '',
          `ASR: ${config.asr.provider} (${getAsrModel()})`,
          `LLM: ${config.llm.provider} (${getLlmModel()})`,
          `TTS: ${config.tts.provider} (${getTtsModel()})`,
          config.compareMode
            ? `Compare: ON (claude/${config.llm.claudeModel} + openai/${config.llm.openaiModel})`
            : 'Compare: OFF',
          `Language: ${config.language}`,
          `Timezone: ${config.timezone}`,
          '',
          elevenLabs,
          openai,
          anthropic,
          '',
          getServerInfo(),
          '',
          '#bot',
        ];
        await sendSplitMessages(bot.api, chatId, lines.join('\n')).catch(() => {});
      }
    },
  });

  const shutdown = (signal: string) => {
    logInfo('app.shutdown', { signal });
    journal?.close();
    bot.stop();
    process.exit(0);
  };
  process.on('SIGINT', () => shutdown('SIGINT'));
  process.on('SIGTERM', () => shutdown('SIGTERM'));
}

main().catch((err) => {
  logError('app.fatal', err);
  process.exit(1);
});
