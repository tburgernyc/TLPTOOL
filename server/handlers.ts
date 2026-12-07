import Anthropic from '@anthropic-ai/sdk';
import {
  IntroModelOutputSchema,
  ReadingRequestSchema,
  ReadingSetupSchema,
  type IntroResponse,
  type ReadingStreamEvent,
  type TransitReport
} from '../src/lib/schemas.js';
import { getCardById } from '../src/tarot/rwsDictionary.js';
import { computeTransitReport, formatTransitBrief } from './astro/ephemeris.js';
import { buildIntroParams, buildReadingParams, resolveModelConfig } from './claude/payloads.js';

export type Env = Record<string, string | undefined>;

export interface Deps {
  env: Env;
  /** Injected so tests never touch the network. */
  createClient?: (apiKey: string) => Pick<Anthropic, 'beta'>;
}

export interface JsonResult {
  kind: 'json';
  status: number;
  body: unknown;
}

export interface StreamResult {
  kind: 'stream';
  run: (emit: (e: ReadingStreamEvent) => void, signal: AbortSignal) => Promise<void>;
}

export const MISSING_KEY_MESSAGE =
  'ANTHROPIC_API_KEY is not set on the server. Add it to .env for local dev, or to the Vercel project environment variables, then restart.';

const json = (status: number, body: unknown): JsonResult => ({ kind: 'json', status, body });

function getClient(deps: Deps): { client: Pick<Anthropic, 'beta'> } | { error: JsonResult } {
  const apiKey = deps.env.ANTHROPIC_API_KEY?.trim();
  if (!apiKey) return { error: json(500, { error: MISSING_KEY_MESSAGE, code: 'missing_api_key' }) };
  const client = deps.createClient ? deps.createClient(apiKey) : new Anthropic({ apiKey });
  return { client };
}

export function describeApiError(err: unknown): { status: number; message: string } {
  if (err instanceof Anthropic.AuthenticationError) return { status: 502, message: 'Anthropic rejected the API key (401). Check ANTHROPIC_API_KEY.' };
  if (err instanceof Anthropic.PermissionDeniedError) return { status: 502, message: 'This API key is not allowed to use the configured model (403). Check TLP_MODEL.' };
  if (err instanceof Anthropic.NotFoundError) return { status: 502, message: 'Model not found (404). Check TLP_MODEL.' };
  if (err instanceof Anthropic.RateLimitError) return { status: 429, message: 'Rate limited by the Claude API. Wait a minute and try again.' };
  if (err instanceof Anthropic.BadRequestError) return { status: 502, message: `Claude API rejected the request: ${err.message}` };
  if (err instanceof Anthropic.APIConnectionError) return { status: 502, message: 'Could not reach the Claude API. Check your network.' };
  if (err instanceof Anthropic.APIError) return { status: 502, message: `Claude API error: ${err.message}` };
  return { status: 500, message: err instanceof Error ? err.message : String(err) };
}

function zodMessage(issues: Array<{ path: PropertyKey[]; message: string }>): string {
  return issues.map((i) => `${i.path.join('.') || 'body'}: ${i.message}`).join('; ');
}

export function handleTransits(body: unknown): JsonResult {
  const parsed = ReadingSetupSchema.safeParse(body);
  if (!parsed.success) return json(400, { error: zodMessage(parsed.error.issues) });
  try {
    return json(200, computeTransitReport(parsed.data.sign, parsed.data.start, parsed.data.end));
  } catch (err) {
    return json(500, { error: `Ephemeris failed: ${err instanceof Error ? err.message : String(err)}` });
  }
}

export async function handleIntro(body: unknown, deps: Deps, signal?: AbortSignal): Promise<JsonResult> {
  const parsed = ReadingSetupSchema.safeParse(body);
  if (!parsed.success) return json(400, { error: zodMessage(parsed.error.issues) });
  const setup = parsed.data;
  const got = getClient(deps);
  if ('error' in got) return got.error;

  const warnings: string[] = [];
  let report: TransitReport | null = null;
  try {
    report = computeTransitReport(setup.sign, setup.start, setup.end);
  } catch (err) {
    warnings.push(`Astrology could not be computed (${err instanceof Error ? err.message : String(err)}). The intro avoids specific transits.`);
  }

  const cfg = resolveModelConfig(deps.env);
  try {
    const stream = got.client.beta.messages.stream(buildIntroParams(cfg, setup, report ? formatTransitBrief(report) : null), { signal });
    const msg = await stream.finalMessage();
    if (msg.stop_reason === 'refusal') return json(502, { error: 'Claude declined to write this intro. Try rewording the topic.' });
    if (msg.stop_reason === 'max_tokens') return json(502, { error: 'The intro was cut off (max_tokens). Try again.' });

    const text = msg.content.flatMap((b) => (b.type === 'text' ? [b.text] : [])).join('');
    let raw: unknown;
    try {
      raw = JSON.parse(text);
    } catch {
      return json(502, { error: 'Claude returned an intro that was not valid JSON. Try again.' });
    }
    const out = IntroModelOutputSchema.safeParse(raw);
    if (!out.success) return json(502, { error: `Intro JSON did not match the schema: ${zodMessage(out.error.issues)}` });

    const knownIds = new Set(report?.events.map((e) => e.id) ?? []);
    const highlights = out.data.astrology_summary.highlights.map((h) => ({
      eventId: h.event_id,
      plainEnglish: h.plain_english,
      verified: knownIds.has(h.event_id)
    }));
    const unverified = highlights.filter((h) => !h.verified);
    if (unverified.length) {
      warnings.push(`Claude referenced ${unverified.length} event(s) not in the computed sky data: ${unverified.map((h) => h.eventId).join(', ')}. Check those lines in the intro before recording.`);
    }

    const response: IntroResponse = {
      introScript: out.data.intro_script.trim(),
      astrology: { theme: out.data.astrology_summary.theme, highlights },
      transits: report,
      warnings,
      model: msg.model
    };
    return json(200, response);
  } catch (err) {
    const { status, message } = describeApiError(err);
    return json(status, { error: message });
  }
}

export function handleReading(body: unknown, deps: Deps): JsonResult | StreamResult {
  const parsed = ReadingRequestSchema.safeParse(body);
  if (!parsed.success) return json(400, { error: zodMessage(parsed.error.issues) });
  const req = parsed.data;

  const slots = new Set(req.pulls.map((p) => p.slotIndex));
  const ids = new Set(req.pulls.map((p) => p.cardId));
  if (slots.size !== 13) return json(400, { error: 'pulls must cover slots 1 to 13 exactly once' });
  if (ids.size !== 13) return json(400, { error: 'a card can only appear once in the spread' });
  const unknown = req.pulls.filter((p) => !getCardById(p.cardId));
  if (unknown.length) return json(400, { error: `unknown card id(s): ${unknown.map((p) => p.cardId).join(', ')}` });

  const got = getClient(deps);
  if ('error' in got) return got.error;
  const cfg = resolveModelConfig(deps.env);

  return {
    kind: 'stream',
    run: async (emit, signal) => {
      try {
        const stream = got.client.beta.messages.stream(buildReadingParams(cfg, req), { signal });
        for await (const event of stream) {
          if (event.type === 'content_block_delta' && event.delta.type === 'text_delta') {
            emit({ type: 'text', text: event.delta.text });
          }
        }
        const msg = await stream.finalMessage();
        if (msg.stop_reason === 'refusal') {
          emit({ type: 'error', message: 'Claude stopped this reading partway (refusal). Press Regenerate to try again.' });
          return;
        }
        emit({ type: 'done', stopReason: msg.stop_reason, model: msg.model });
      } catch (err) {
        if (signal.aborted) return;
        emit({ type: 'error', message: describeApiError(err).message });
      }
    }
  };
}
