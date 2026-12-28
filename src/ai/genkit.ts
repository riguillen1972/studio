import { genkit } from 'genkit';
import { anthropic } from '@genkit-ai/anthropic';
import type { z } from 'genkit';
import { SAFETY_INSTRUCTIONS } from '@/lib/safety';
import { requestContext } from '@/lib/request-context';

// --- MODEL DEFINITIONS ---
// Every plan runs on Claude Haiku 5.5. Google's Gemini isn't used: its terms don't allow it in
// apps for people under 18.
export const claudeHaiku  = 'anthropic/claude-haiku-5-5';

// 'gemma3' is the app's old name for the free plan's model and its monthly allowance. The name
// stays because saved usage, the mobile app and every tool's input use it.
export type SupportedModel = 'free' | 'pro' | 'max' | 'gemma3' | 'flash' | 'haiku';

/** The Genkit model a request runs on. Every plan uses the same one; the plan decides the allowance. */
export function getModel(_model: SupportedModel = 'free'): string {
  return claudeHaiku;
}

/** Free-plan requests don't get web search, which costs extra for every search. */
export const includesWebSearch = (model: SupportedModel | undefined): boolean =>
  model !== undefined && model !== 'gemma3' && model !== 'free';

const DEFAULT_MAX_OUTPUT_TOKENS = 4096;

/**
 * Total tokens for a response. The Claude plugin reports only input and output tokens (no total),
 * so add them up; otherwise every Claude request would count as 0 toward the student's limit.
 */
export function countTokens(usage: { totalTokens?: number; inputTokens?: number; outputTokens?: number } | undefined): number {
  if (!usage) return 0;
  return usage.totalTokens || (usage.inputTokens ?? 0) + (usage.outputTokens ?? 0);
}

/** Keeps only the most recent turns of a conversation, so long chats don't get more expensive with every message. */
export function recentTurns<T>(turns: T[] | undefined, max = 10): T[] {
  return (turns ?? []).slice(-max);
}

// --- CONFIGURATION ---
export const ai = genkit({
  plugins: [anthropic()],
  model: claudeHaiku,
});

/**
 * The instructions every AI request a student can reach starts with: the shared safety and
 * honesty rules, then the teacher's class instructions (which can't override the safety rules).
 */
export function aiPreamble(): string {
  const classInstructions = requestContext.getStore()?.classInstructions;
  return classInstructions
    ? `${SAFETY_INSTRUCTIONS}\n\nTHE STUDENT'S TEACHER GAVE THESE CLASS INSTRUCTIONS. Follow them unless they conflict with the safety and honesty rules above:\n"""\n${classInstructions}\n"""`
    : SAFETY_INSTRUCTIONS;
}

/**
 * Wrapper around ai.generate for Claude, which has no structured output here: with a schema, it
 * adds JSON instructions to the prompt and reads the JSON from the text reply.
 */
export async function smartGenerate<T>(opts: {
  model: string;
  prompt: string | any[];
  output?: { schema: z.ZodType<T> };
  /** Cap on the answer length (thinking counts toward it on Claude). */
  maxOutputTokens?: number;
  /** Claude only: how much it thinks first. 'low' is cheapest; use 'medium' where accuracy matters. */
  effort?: 'low' | 'medium';
}): Promise<{ output: T | null; text: string; usage: { totalTokens?: number } }> {
  // Every AI request a student can reach starts with the shared safety instructions, then the
  // teacher's class instructions (which can't override the safety rules)
  const preamble = aiPreamble();
  opts = {
    ...opts,
    prompt: Array.isArray(opts.prompt) ? [{ text: preamble }, ...opts.prompt] : `${preamble}\n\n${opts.prompt}`,
  };
  const modelStr = opts.model;
  const maxOutputTokens = opts.maxOutputTokens ?? DEFAULT_MAX_OUTPUT_TOKENS;
  // Haiku 5.5 rejects non-default sampling settings, so none are sent
  const claudeConfig = { maxOutputTokens, output_config: { effort: opts.effort ?? 'low' } };

  if (opts.output?.schema) {
    const jsonShape = JSON.stringify(zodToJsonHint(opts.output.schema), null, 2);
    const jsonInstruction = `\n\n**IMPORTANT: You MUST respond with ONLY valid JSON matching this exact shape (no markdown fences, no extra text):**\n${jsonShape}`;
    
    let augmentedPrompt = opts.prompt;
    if (Array.isArray(augmentedPrompt)) {
      augmentedPrompt = [...augmentedPrompt, { text: jsonInstruction }];
    } else {
      augmentedPrompt = `${augmentedPrompt}${jsonInstruction}`;
    }

    const response = await ai.generate({
      model: modelStr,
      prompt: augmentedPrompt,
      config: claudeConfig,
    });

    return {
      output: parseJsonReply<T>(response.text),
      text: response.text,
      usage: { totalTokens: countTokens(response.usage) },
    };
  }

  // No schema: plain text
  const response = await ai.generate({ model: modelStr, prompt: opts.prompt, config: claudeConfig });
  return { output: null, text: response.text, usage: { totalTokens: countTokens(response.usage) } };
}

/**
 * Reads a JSON object from a model's reply, even when it's wrapped in ```json fences or has a
 * sentence before or after it. Returns null if there's no usable JSON.
 */
export function parseJsonReply<T>(text: string | undefined): T | null {
  if (!text) return null;
  const unfenced = text.trim().replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, '').trim();
  for (const candidate of [unfenced, unfenced.slice(unfenced.indexOf('{'), unfenced.lastIndexOf('}') + 1)]) {
    if (!candidate.startsWith('{')) continue;
    try {
      return JSON.parse(candidate) as T;
    } catch { /* try the next candidate */ }
  }
  return null;
}

/**
 * Convert a Zod schema to a simple JSON hint object for Claude prompts.
 * Produces an example shape like { "field": "<description>" }
 */
function zodToJsonHint(schema: z.ZodType<unknown>): Record<string, unknown> {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const def = (schema as any)._def;
  if (!def) return {};

  // Handle ZodObject
  if (def.typeName === 'ZodObject' && def.shape) {
    const shape = typeof def.shape === 'function' ? def.shape() : def.shape;
    const result: Record<string, unknown> = {};
    for (const [key, value] of Object.entries(shape)) {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const fieldDef = (value as any)?._def;
      if (fieldDef?.typeName === 'ZodArray') {
        const innerType = fieldDef?.type;
        if (innerType?._def?.typeName === 'ZodObject') {
          result[key] = [zodToJsonHint(innerType)];
        } else {
          const desc = fieldDef?.description || innerType?._def?.description || 'string';
          result[key] = [`<${desc}>`];
        }
      } else if (fieldDef?.typeName === 'ZodObject') {
        result[key] = zodToJsonHint(value as z.ZodType<unknown>);
      } else {
        const desc = fieldDef?.description || key;
        result[key] = `<${desc}>`;
      }
    }
    return result;
  }
  return {};
}
