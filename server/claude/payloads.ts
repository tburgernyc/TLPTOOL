import type Anthropic from '@anthropic-ai/sdk';
import type { ReadingRequest, ReadingSetup } from '../../src/lib/schemas.js';
import { INTRO_TASK, READING_TASK, TJ_SYSTEM_PROMPT } from './prompts.js';
import { describePull, relationalNotes, spreadStats } from './spreadAnalysis.js';

export type Effort = 'low' | 'medium' | 'high' | 'xhigh' | 'max';

export interface ModelConfig {
  model: string;
  effort: Effort;
}

export const DEFAULT_MODEL = 'claude-opus-5-5';
export const DEFAULT_EFFORT: Effort = 'high';
/** Streaming requests: room for adaptive thinking plus a 2,000+ word script. */
export const READING_MAX_TOKENS = 64_000;
export const INTRO_MAX_TOKENS = 32_000;
export const FALLBACK_BETA = 'server-side-fallback-2026-07-01';

/** Models that accept server-side `fallbacks: "default"` on the Claude API. */
const FALLBACK_MODELS = new Set(['claude-opus-5-5', 'claude-opus-5', 'claude-sonnet-5-5', 'claude-fable-5-2', 'claude-fable-5-1']);
const EFFORTS: readonly Effort[] = ['low', 'medium', 'high', 'xhigh', 'max'];

export function resolveModelConfig(env: Record<string, string | undefined>): ModelConfig {
  const model = env.TLP_MODEL?.trim() || DEFAULT_MODEL;
  const rawEffort = env.TLP_EFFORT?.trim() as Effort | undefined;
  const effort = rawEffort && EFFORTS.includes(rawEffort) ? rawEffort : DEFAULT_EFFORT;
  return { model, effort };
}

type StreamParams = Anthropic.Beta.Messages.MessageCreateParamsStreaming;

function baseParams(cfg: ModelConfig, maxTokens: number): Omit<StreamParams, 'messages' | 'stream'> {
  const useFallbacks = FALLBACK_MODELS.has(cfg.model);
  return {
    model: cfg.model,
    max_tokens: maxTokens,
    system: TJ_SYSTEM_PROMPT,
    thinking: { type: 'adaptive' },
    ...(useFallbacks ? { betas: [FALLBACK_BETA], fallbacks: 'default' as const } : {})
  };
}

/** JSON schema for the intro's structured output. Mirrors IntroModelOutputSchema in src/lib/schemas.ts. */
export const INTRO_JSON_SCHEMA = {
  type: 'object',
  additionalProperties: false,
  required: ['astrology_summary', 'intro_script'],
  properties: {
    astrology_summary: {
      type: 'object',
      additionalProperties: false,
      required: ['theme', 'highlights'],
      properties: {
        theme: { type: 'string' },
        highlights: {
          type: 'array',
          items: {
            type: 'object',
            additionalProperties: false,
            required: ['event_id', 'plain_english'],
            properties: { event_id: { type: 'string' }, plain_english: { type: 'string' } }
          }
        }
      }
    },
    intro_script: { type: 'string' }
  }
} as const;

function audienceLine(setup: ReadingSetup): string {
  const collective = setup.readingFor.trim().toLowerCase() === 'collective';
  return collective
    ? `Reading for: the ${setup.sign} collective (everyone with ${setup.sign} Sun, Moon or Rising). Speak to the group.`
    : `Reading for: ${setup.readingFor}, a ${setup.sign}. Use their name naturally.`;
}

export function buildIntroParams(cfg: ModelConfig, setup: ReadingSetup, transitBrief: string | null): StreamParams {
  const sky = transitBrief
    ? `Computed sky data (the only astrology you may use; cite events by their [id]):\n${transitBrief}`
    : 'Computed sky data: UNAVAILABLE. The ephemeris could not be computed for this request. Do not mention any specific transit, date or retrograde. Keep the astrology to the sign\'s general nature and say plainly that you will keep the focus on the cards. Return an empty highlights array.';
  return {
    ...baseParams(cfg, INTRO_MAX_TOKENS),
    output_config: { effort: cfg.effort, format: { type: 'json_schema', schema: INTRO_JSON_SCHEMA } },
    stream: true,
    messages: [
      {
        role: 'user',
        content: [
          `Sign: ${setup.sign}`,
          `Timeframe: ${setup.start} to ${setup.end}`,
          `Topic: ${setup.topic}`,
          audienceLine(setup),
          '',
          sky,
          '',
          INTRO_TASK
        ].join('\n')
      }
    ]
  };
}

export function buildReadingPrompt(req: ReadingRequest): string {
  const pulls = [...req.pulls].sort((a, b) => a.slotIndex - b.slotIndex);
  const intro = req.introScript.trim();
  const introTail = intro.length > 1_500 ? `…${intro.slice(-1_500)}` : intro;
  const rel = relationalNotes(pulls);
  return [
    `Sign: ${req.setup.sign}`,
    `Timeframe: ${req.setup.start} to ${req.setup.end}`,
    `Topic: ${req.setup.topic}`,
    audienceLine(req.setup),
    '',
    `Astrology summary already given in the intro (use only this):\n${req.astrologyBrief.trim() || 'None available; do not reference specific transits.'}`,
    '',
    `End of the intro TJ just spoke:\n"""\n${introTail}\n"""`,
    '',
    'The thirteen cards, in pull order:',
    pulls.map(describePull).join('\n\n'),
    '',
    'Spread overview:',
    spreadStats(pulls).map((l) => `- ${l}`).join('\n'),
    '',
    'Relational notes between neighboring cards:',
    rel.length ? rel.map((l) => `- ${l}`).join('\n') : '- None beyond the sequence itself.',
    '',
    READING_TASK
  ].join('\n');
}

export function buildReadingParams(cfg: ModelConfig, req: ReadingRequest): StreamParams {
  return {
    ...baseParams(cfg, READING_MAX_TOKENS),
    output_config: { effort: cfg.effort },
    stream: true,
    messages: [{ role: 'user', content: buildReadingPrompt(req) }]
  };
}
