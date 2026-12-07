import Anthropic from '@anthropic-ai/sdk';
import type { ReadingStreamEvent } from '../src/lib/schemas.js';
import { MISSING_KEY_MESSAGE, describeApiError, handleIntro, handleReading, handleTransits, type Deps } from '../server/handlers.js';

const setup = { sign: 'Scorpio', start: '2026-12-01', end: '2026-12-15', topic: 'Love', readingFor: 'Collective' };
const pulls = ['major-19', 'major-9', 'swords-13', 'cups-2', 'wands-13', 'pentacles-10', 'major-18', 'cups-1', 'swords-6', 'major-16', 'pentacles-9', 'wands-3', 'major-0'].map(
  (cardId, i) => ({ slotIndex: i + 1, cardId, orientation: 'upright' as const })
);
const readingBody = { setup, introScript: 'Welcome back.', astrologyBrief: 'Theme: x', pulls };

type FakeMessage = { stop_reason: string; model: string; content: Array<{ type: 'text'; text: string }> };

function fakeClient(opts: { events?: unknown[]; final: FakeMessage; throwErr?: unknown }) {
  const calls: unknown[] = [];
  const keys: string[] = [];
  const deps: Deps = {
    env: { ANTHROPIC_API_KEY: 'test-key' },
    createClient: (apiKey) => {
      keys.push(apiKey);
      return {
        beta: {
          messages: {
            stream: (params: unknown) => {
              calls.push(params);
              if (opts.throwErr) throw opts.throwErr;
              return {
                async *[Symbol.asyncIterator]() {
                  for (const e of opts.events ?? []) yield e;
                },
                finalMessage: async () => opts.final
              };
            }
          }
        }
      } as unknown as Pick<Anthropic, 'beta'>;
    }
  };
  return { deps, calls, keys };
}

async function collect(result: ReturnType<typeof handleReading>): Promise<ReadingStreamEvent[]> {
  if (result.kind !== 'stream') throw new Error(`expected stream, got ${JSON.stringify(result)}`);
  const out: ReadingStreamEvent[] = [];
  await result.run((e) => out.push(e), new AbortController().signal);
  return out;
}

describe('API handlers', () => {
  it('returns a clear 500 when ANTHROPIC_API_KEY is missing', async () => {
    const intro = await handleIntro(setup, { env: {} });
    expect(intro).toEqual({ kind: 'json', status: 500, body: { error: MISSING_KEY_MESSAGE, code: 'missing_api_key' } });
    const reading = handleReading(readingBody, { env: { ANTHROPIC_API_KEY: '   ' } });
    expect(reading).toMatchObject({ kind: 'json', status: 500 });
  });

  it('validates input before touching the API', async () => {
    const { deps, calls } = fakeClient({ final: { stop_reason: 'end_turn', model: 'm', content: [] } });
    expect(await handleIntro({ ...setup, sign: 'Ophiuchus' }, deps)).toMatchObject({ status: 400 });
    expect(await handleIntro({ ...setup, end: '2026-11-01' }, deps)).toMatchObject({ status: 400 });
    expect(handleReading({ ...readingBody, pulls: pulls.slice(0, 12) }, deps)).toMatchObject({ status: 400 });
    expect(handleReading({ ...readingBody, pulls: pulls.map((p) => ({ ...p, cardId: 'major-0' })) }, deps)).toMatchObject({ status: 400 });
    expect(handleReading({ ...readingBody, pulls: pulls.map((p, i) => (i === 0 ? { ...p, cardId: 'major-99' } : p)) }, deps)).toMatchObject({ status: 400 });
    expect(calls).toHaveLength(0);
  });

  it('computes transits without any API key', () => {
    const r = handleTransits(setup);
    expect(r.status).toBe(200);
    const body = r.body as { events: Array<{ id: string }> };
    expect(body.events.some((e) => e.id.startsWith('lunation-new-moon-2026-12-09'))).toBe(true);
  });

  it('builds the intro from structured output and flags event ids the ephemeris never produced', async () => {
    const transits = handleTransits(setup).body as { events: Array<{ id: string }> };
    const realId = transits.events[0]!.id;
    const modelJson = {
      astrology_summary: { theme: 'Venus brings it home', highlights: [{ event_id: realId, plain_english: 'real' }, { event_id: 'made-up-transit', plain_english: 'fake' }] },
      intro_script: '  Welcome back to Tarot Light Path...  '
    };
    const { deps, calls, keys } = fakeClient({ final: { stop_reason: 'end_turn', model: 'claude-opus-5-5', content: [{ type: 'text', text: JSON.stringify(modelJson) }] } });
    const res = await handleIntro(setup, deps);
    expect(res.status).toBe(200);
    const body = res.body as { introScript: string; astrology: { highlights: Array<{ verified: boolean }> }; warnings: string[] };
    expect(body.introScript).toBe('Welcome back to Tarot Light Path...');
    expect(body.astrology.highlights.map((h) => h.verified)).toEqual([true, false]);
    expect(body.warnings.join(' ')).toContain('made-up-transit');
    expect(keys).toEqual(['test-key']);
    expect(JSON.stringify(calls[0])).toContain(realId);
  });

  it('rejects a non-JSON or refused intro with a readable error', async () => {
    const bad = fakeClient({ final: { stop_reason: 'end_turn', model: 'm', content: [{ type: 'text', text: 'not json' }] } });
    expect(await handleIntro(setup, bad.deps)).toMatchObject({ status: 502 });
    const refused = fakeClient({ final: { stop_reason: 'refusal', model: 'm', content: [] } });
    expect(await handleIntro(setup, refused.deps)).toMatchObject({ status: 502, body: { error: expect.stringMatching(/declined/) } });
  });

  it('streams reading text deltas as NDJSON events and ends with done', async () => {
    const { deps, calls } = fakeClient({
      events: [
        { type: 'message_start' },
        { type: 'content_block_delta', delta: { type: 'thinking_delta', thinking: 'hidden' } },
        { type: 'content_block_delta', delta: { type: 'text_delta', text: 'Alright, ' } },
        { type: 'content_block_delta', delta: { type: 'text_delta', text: 'let\'s talk.' } }
      ],
      final: { stop_reason: 'end_turn', model: 'claude-opus-5-5', content: [] }
    });
    const events = await collect(handleReading(readingBody, deps));
    expect(events).toEqual([
      { type: 'text', text: 'Alright, ' },
      { type: 'text', text: "let's talk." },
      { type: 'done', stopReason: 'end_turn', model: 'claude-opus-5-5' }
    ]);
    expect((calls[0] as { stream: boolean }).stream).toBe(true);
  });

  it('turns API failures and refusals into stream error events', async () => {
    const refused = fakeClient({ events: [], final: { stop_reason: 'refusal', model: 'm', content: [] } });
    expect((await collect(handleReading(readingBody, refused.deps)))[0]).toMatchObject({ type: 'error' });
    const boom = fakeClient({ final: { stop_reason: 'end_turn', model: 'm', content: [] }, throwErr: new Error('socket hang up') });
    expect(await collect(handleReading(readingBody, boom.deps))).toEqual([{ type: 'error', message: 'socket hang up' }]);
  });

  it('maps SDK error classes to friendly messages', () => {
    const rate = new Anthropic.RateLimitError(429, { error: { message: 'slow down' } }, 'slow down', new Headers());
    expect(describeApiError(rate)).toMatchObject({ status: 429 });
    const auth = new Anthropic.AuthenticationError(401, { error: {} }, 'bad key', new Headers());
    expect(describeApiError(auth).message).toMatch(/ANTHROPIC_API_KEY/);
  });
});
