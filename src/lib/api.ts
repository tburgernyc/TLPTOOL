import { createNdjsonParser } from './ndjson.js';
import type { IntroResponse, ReadingRequest, ReadingSetup, ReadingStreamEvent } from './schemas.js';

async function errorFrom(res: Response): Promise<Error> {
  try {
    const body = (await res.json()) as { error?: string };
    return new Error(body.error ?? `${res.status} ${res.statusText}`);
  } catch {
    return new Error(`${res.status} ${res.statusText}`);
  }
}

export async function requestIntro(setup: ReadingSetup, signal?: AbortSignal): Promise<IntroResponse> {
  const res = await fetch('/api/intro', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(setup),
    signal
  });
  if (!res.ok) throw await errorFrom(res);
  return (await res.json()) as IntroResponse;
}

/**
 * Streams the reading. Resolves when the stream ends; rejects on HTTP errors, stream error events,
 * or a stream that ends without a "done" event (dropped connection).
 */
export async function streamReading(req: ReadingRequest, onText: (t: string) => void, signal: AbortSignal): Promise<{ stopReason: string | null; model: string }> {
  const res = await fetch('/api/reading', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(req),
    signal
  });
  if (!res.ok) throw await errorFrom(res);
  if (!res.body) throw new Error('No response body from /api/reading');

  let done: { stopReason: string | null; model: string } | null = null;
  let streamError: string | null = null;
  const parser = createNdjsonParser<ReadingStreamEvent>((e) => {
    if (e.type === 'text') onText(e.text);
    else if (e.type === 'done') done = { stopReason: e.stopReason, model: e.model };
    else if (e.type === 'error') streamError = e.message;
  });

  const reader = res.body.pipeThrough(new TextDecoderStream()).getReader();
  for (;;) {
    const { value, done: finished } = await reader.read();
    if (finished) break;
    parser.push(value);
  }
  parser.flush();
  if (streamError) throw new Error(streamError);
  if (!done) throw new Error('The reading stream ended early (connection dropped or server timeout). Press Regenerate.');
  return done;
}
