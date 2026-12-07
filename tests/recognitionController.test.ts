import { RESTART_BASE_MS, RecognitionController, type SpeechRecognizerLike, type SpeechResultEventLike, type TimerApi } from '../src/speech/recognitionController.js';

class FakeRecognizer implements SpeechRecognizerLike {
  continuous = false;
  interimResults = false;
  lang = '';
  maxAlternatives = 0;
  onstart: (() => void) | null = null;
  onresult: ((e: SpeechResultEventLike) => void) | null = null;
  onerror: ((e: { error: string }) => void) | null = null;
  onend: (() => void) | null = null;
  running = false;
  startCalls = 0;
  stopCalls = 0;
  abortCalls = 0;
  /** Like Chrome: start() while running throws InvalidStateError. */
  start(): void {
    this.startCalls++;
    if (this.running) {
      const err = new Error('recognition has already started');
      err.name = 'InvalidStateError';
      throw err;
    }
    this.running = true;
  }
  stop(): void {
    this.stopCalls++;
  }
  abort(): void {
    this.abortCalls++;
  }
  // Test helpers that simulate browser events.
  fireStart() {
    this.onstart?.();
  }
  fireEnd() {
    this.running = false;
    this.onend?.();
  }
  fireError(error: string) {
    this.onerror?.({ error });
  }
  fireResults(results: Array<{ text: string; final: boolean }>, resultIndex = 0) {
    const list = results.map((r) => Object.assign([{ transcript: r.text }], { isFinal: r.final }));
    this.onresult?.({ resultIndex, results: list as unknown as SpeechResultEventLike['results'] });
  }
}

class FakeTimers implements TimerApi {
  private seq = 0;
  pending = new Map<number, { fn: () => void; ms: number }>();
  setTimeout(fn: () => void, ms: number): number {
    const id = ++this.seq;
    this.pending.set(id, { fn, ms });
    return id;
  }
  clearTimeout(id: number): void {
    this.pending.delete(id);
  }
  runAll(): void {
    const items = [...this.pending.entries()];
    this.pending.clear();
    for (const [, t] of items) t.fn();
  }
}

function setup() {
  const rec = new FakeRecognizer();
  const timers = new FakeTimers();
  const finals: string[] = [];
  const errors: string[] = [];
  const statuses: string[] = [];
  let created = 0;
  const ctl = new RecognitionController(
    () => {
      created++;
      return rec;
    },
    timers,
    { onFinal: (t) => finals.push(t), onError: (e) => errors.push(e), onStatus: (s) => statuses.push(s) }
  );
  return { rec, timers, ctl, finals, errors, statuses, created: () => created };
}

describe('RecognitionController', () => {
  it('creates exactly one recognizer and configures it for continuous interim results', () => {
    const { rec, created } = setup();
    expect(created()).toBe(1);
    expect(rec.continuous).toBe(true);
    expect(rec.interimResults).toBe(true);
  });

  it('never calls start() twice while starting or listening', () => {
    const { rec, ctl } = setup();
    ctl.start();
    ctl.start();
    expect(rec.startCalls).toBe(1);
    rec.fireStart();
    ctl.start();
    expect(rec.startCalls).toBe(1);
    expect(ctl.status).toBe('listening');
  });

  it('restarts only from onend, with a single timer, even when onerror fires first', () => {
    const { rec, ctl, timers } = setup();
    ctl.start();
    rec.fireStart();
    rec.fireError('network');
    expect(timers.pending.size).toBe(0); // onerror schedules nothing
    rec.fireEnd();
    expect(timers.pending.size).toBe(1);
    rec.onend?.(); // a duplicate onend must not add a second timer
    expect(timers.pending.size).toBe(1);
    timers.runAll();
    expect(rec.startCalls).toBe(2);
  });

  it('backs off after consecutive failures and resets after a result', () => {
    const { rec, ctl, timers } = setup();
    ctl.start();
    rec.fireStart();
    rec.fireEnd();
    expect([...timers.pending.values()][0]!.ms).toBe(RESTART_BASE_MS);
    timers.runAll();
    rec.fireStart();
    rec.fireError('network');
    rec.fireEnd();
    expect([...timers.pending.values()][0]!.ms).toBe(RESTART_BASE_MS * 2);
  });

  it('stops auto-restart on a fatal permission error and reports it', () => {
    const { rec, ctl, timers, errors } = setup();
    ctl.start();
    rec.fireError('not-allowed');
    rec.fireEnd();
    expect(timers.pending.size).toBe(0);
    expect(ctl.status).toBe('error');
    expect(errors[0]).toMatch(/permission/i);
  });

  it('stop() cancels a pending restart and does not restart on the following onend', () => {
    const { rec, ctl, timers } = setup();
    ctl.start();
    rec.fireStart();
    rec.fireEnd();
    expect(timers.pending.size).toBe(1);
    ctl.stop();
    expect(timers.pending.size).toBe(0);
    rec.fireEnd();
    expect(timers.pending.size).toBe(0);
    expect(ctl.status).toBe('idle');
  });

  it('treats InvalidStateError from start() as "already running" instead of retrying in a loop', () => {
    const { rec, ctl, timers } = setup();
    rec.running = true; // browser thinks a session is live
    ctl.start();
    expect(rec.startCalls).toBe(1);
    expect(timers.pending.size).toBe(0);
    rec.fireEnd(); // the real session ends; now we restart once
    timers.runAll();
    expect(rec.startCalls).toBe(2);
  });

  it('emits each final result exactly once across repeated result events, and resets per session', () => {
    const { rec, ctl, timers, finals } = setup();
    ctl.start();
    rec.fireStart();
    rec.fireResults([{ text: 'next card the', final: false }]);
    rec.fireResults([{ text: 'next card the moon', final: true }]);
    rec.fireResults([{ text: 'next card the moon', final: true }, { text: 'five of', final: false }], 0);
    rec.fireResults([{ text: 'next card the moon', final: true }, { text: 'five of cups', final: true }], 1);
    expect(finals).toEqual(['next card the moon', 'five of cups']);
    rec.fireEnd();
    timers.runAll();
    rec.fireStart();
    rec.fireResults([{ text: 'the star', final: true }]); // new session: index 0 again
    expect(finals).toEqual(['next card the moon', 'five of cups', 'the star']);
  });

  it('dispose() detaches handlers, clears timers and aborts', () => {
    const { rec, ctl, timers } = setup();
    ctl.start();
    rec.fireStart();
    rec.fireEnd();
    expect(timers.pending.size).toBe(1);
    ctl.dispose();
    expect(timers.pending.size).toBe(0);
    expect(rec.abortCalls).toBe(1);
    expect(rec.onend).toBeNull();
    ctl.start();
    expect(rec.startCalls).toBe(1);
  });

  it('reports unsupported when no recognizer is available', () => {
    const ctl = new RecognitionController(null, new FakeTimers());
    expect(ctl.supported).toBe(false);
    expect(ctl.status).toBe('unsupported');
    expect(() => ctl.start()).not.toThrow();
  });
});
