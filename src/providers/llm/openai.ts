import OpenAI from 'openai';
import type { LLMProvider, LLMResult, ChatMessage } from './index.js';
import { ApiBalanceError } from './claude.js';
import { withRetry } from '../../utils/retry.js';

// Standard short-context estimates per million tokens, before prompt caching.
const OPENAI_PRICING: Record<string, { input: number; output: number }> = {
  'gpt-6.2-sol': { input: 2.0, output: 10.0 },
  'gpt-5.6-sol': { input: 5.0, output: 30.0 },
  'gpt-5.6-terra': { input: 2.0, output: 12.0 },
  'gpt-5.6-luna': { input: 1.0, output: 6.0 },
  'gpt-5.5': { input: 5.0, output: 30.0 },
  'gpt-5.4': { input: 3.0, output: 15.0 },
  'gpt-5.4-mini': { input: 0.75, output: 4.5 },
  'gpt-5.4-pro': { input: 15.0, output: 75.0 },
  'gpt-5.2': { input: 2.5, output: 10.0 },
  'gpt-5.2-pro': { input: 15.0, output: 75.0 },
  'gpt-5.1': { input: 2.5, output: 10.0 },
  'gpt-5': { input: 2.5, output: 10.0 },
  'gpt-5-mini': { input: 0.4, output: 1.6 },
  'gpt-4.1': { input: 2.0, output: 8.0 },
  'gpt-4.1-mini': { input: 0.4, output: 1.6 },
  'gpt-4.1-nano': { input: 0.1, output: 0.4 },
  'gpt-4o': { input: 2.5, output: 10.0 },
  'gpt-4o-mini': { input: 0.15, output: 0.6 },
};
const DEFAULT_OPENAI_PRICING = { input: 5.0, output: 30.0 };
const DEFAULT_MAX_COMPLETION_TOKENS = 4096;
const REASONING_MAX_COMPLETION_TOKENS = 12000;

function isReasoningModel(model: string): boolean {
  return /^(gpt-[56]|o[134])/.test(model);
}

export type ReasoningEffort = 'minimal' | 'low' | 'medium' | 'high';

export class OpenAILLM implements LLMProvider {
  private client: OpenAI;
  readonly providerName = 'openai';

  constructor(
    apiKey: string,
    private model: string,
    private reasoningEffort: ReasoningEffort = 'low',
  ) {
    this.client = new OpenAI({ apiKey });
  }

  get modelName(): string {
    return this.model;
  }

  async analyze(userPrompt: string, systemPrompt: string): Promise<LLMResult> {
    return this.chat([{ role: 'user', content: userPrompt }], systemPrompt);
  }

  async chat(messages: ChatMessage[], systemPrompt: string): Promise<LLMResult> {
    try {
      const reasoningModel = isReasoningModel(this.model);
      const reasoningEffort = this.reasoningEffort === 'minimal' && this.model.startsWith('gpt-6')
        ? 'low'
        : this.reasoningEffort;
      const response = await withRetry(() => this.client.chat.completions.create({
        model: this.model,
        messages: [
          { role: 'system', content: systemPrompt },
          ...messages,
        ],
        max_completion_tokens: reasoningModel ? REASONING_MAX_COMPLETION_TOKENS : DEFAULT_MAX_COMPLETION_TOKENS,
        ...(reasoningModel ? {
          reasoning_effort: reasoningEffort,
          verbosity: 'medium' as const,
        } : {}),
      }));

      const text = response.choices[0]?.message?.content ?? '';
      const inputTokens = response.usage?.prompt_tokens ?? 0;
      const outputTokens = response.usage?.completion_tokens ?? 0;
      const reasoningTokens = response.usage?.completion_tokens_details?.reasoning_tokens;
      const finishReason = response.choices[0]?.finish_reason ?? 'unknown';

      if (!text.trim()) {
        throw new Error(
          `OpenAI LLM returned empty text (finish_reason=${finishReason}, completion_tokens=${outputTokens}, reasoning_tokens=${reasoningTokens ?? 'unknown'})`,
        );
      }

      const pricing = OPENAI_PRICING[this.model] ?? DEFAULT_OPENAI_PRICING;
      const costUsd = (inputTokens * pricing.input + outputTokens * pricing.output) / 1_000_000;

      return { text, usage: { inputTokens, outputTokens, reasoningTokens, costUsd } };
    } catch (err: unknown) {
      if (err instanceof OpenAI.APIError) {
        if (err.status === 401 || err.status === 429 || err.message?.includes('quota') || err.message?.includes('billing')) {
          throw new ApiBalanceError(`OpenAI LLM: ${err.status} ${err.message}`);
        }
      }
      throw err;
    }
  }
}
