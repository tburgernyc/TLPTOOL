/**
 * Framework-free state machine around one Web Speech API recognizer.
 *
 * Guarantees (each is covered by tests/recognitionController.test.ts):
 * - Exactly one recognizer instance for the controller's lifetime.
 * - start() is never called while a session is starting or running (no InvalidStateError storms).
 * - Only onend schedules a restart; onerror never does. At most one restart timer exists at a time.
 * - Fatal errors (mic permission denied, no microphone) stop auto-restart and surface a message.
 * - Each final result is emitted once, even though the browser re-sends the whole results list.
 * - dispose() detaches handlers, clears timers and aborts, so an unmounted component never restarts the mic.
 */

export interface SpeechAlternativeLike {
  transcript: string;
}
export interface SpeechResultLike {
  readonly isFinal: boolean;
  readonly length: number;
  [index: number]: SpeechAlternativeLike | undefined;
}
export interface SpeechResultListLike {
  readonly length: number;
  [index: number]: SpeechResultLike | undefined;
}
export interface SpeechResultEventLike {
  resultIndex: number;
  results: SpeechResultListLike;
}
export interface SpeechErrorEventLike {
  error: string;
  message?: string;
}

export interface SpeechRecognizerLike {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  maxAlternatives: number;
  onstart: (() => void) | null;
  onresult: ((event: SpeechResultEventLike) => void) | null;
  onerror: ((event: SpeechErrorEventLike) => void) | null;
  onend: (() => void) | null;
  start(): void;
  stop(): void;
  abort(): void;
}

export interface TimerApi {
  setTimeout(fn: () => void, ms: number): number;
  clearTimeout(id: number): void;
}

export type ListenerStatus = 'idle' | 'starting' | 'listening' | 'stopping' | 'error' | 'unsupported';

export interface ControllerCallbacks {
  onStatus?: (status: ListenerStatus) => void;
  /** Newly finalized utterances, each delivered exactly once. */
  onFinal?: (text: string) => void;
  /** Current in-progress (interim) text; replaced on every event. */
  onInterim?: (text: string) => void;
  onError?: (message: string) => void;
}

const FATAL_ERRORS = new Set(['not-allowed', 'service-not-allowed', 'audio-capture', 'language-not-supported']);
const SILENT_ERRORS = new Set(['no-speech', 'aborted']);

export const RESTART_BASE_MS = 250;
export const RESTART_MAX_MS = 5_000;

export class RecognitionController {
  private readonly rec: SpeechRecognizerLike | null;
  private readonly timers: TimerApi;
  private readonly cb: ControllerCallbacks;

  private wantListening = false;
  private isStarting = false;
  private isListening = false;
  private restartTimeout: number | null = null;
  private consecutiveFailures = 0;
  private emittedFinals = 0; // count of final results emitted in the current browser session
  private disposed = false;
  private statusValue: ListenerStatus;

  constructor(factory: (() => SpeechRecognizerLike) | null, timers: TimerApi, callbacks: ControllerCallbacks = {}, lang = 'en-US') {
    this.timers = timers;
    this.cb = callbacks;
    this.rec = factory ? factory() : null;
    this.statusValue = this.rec ? 'idle' : 'unsupported';
    if (!this.rec) return;

    this.rec.continuous = true;
    this.rec.interimResults = true;
    this.rec.maxAlternatives = 1;
    this.rec.lang = lang;
    this.rec.onstart = () => this.handleStart();
    this.rec.onresult = (e) => this.handleResult(e);
    this.rec.onerror = (e) => this.handleError(e);
    this.rec.onend = () => this.handleEnd();
  }

  get status(): ListenerStatus {
    return this.statusValue;
  }

  get supported(): boolean {
    return this.rec !== null;
  }

  /** Exposed for tests and diagnostics. */
  get flags(): { wantListening: boolean; isStarting: boolean; isListening: boolean; restartPending: boolean } {
    return { wantListening: this.wantListening, isStarting: this.isStarting, isListening: this.isListening, restartPending: this.restartTimeout !== null };
  }

  start(): void {
    if (!this.rec || this.disposed) return;
    this.wantListening = true;
    this.consecutiveFailures = 0;
    this.tryStart();
  }

  stop(): void {
    if (!this.rec || this.disposed) return;
    this.wantListening = false;
    this.clearRestart();
    if (this.isStarting || this.isListening) {
      this.setStatus('stopping');
      try {
        this.rec.stop();
      } catch {
        // Already stopped: onend will not fire, so settle the flags here.
        this.isStarting = false;
        this.isListening = false;
        this.setStatus('idle');
      }
    } else {
      this.setStatus('idle');
    }
  }

  dispose(): void {
    if (this.disposed) return;
    this.disposed = true;
    this.wantListening = false;
    this.clearRestart();
    if (this.rec) {
      this.rec.onstart = null;
      this.rec.onresult = null;
      this.rec.onerror = null;
      this.rec.onend = null;
      try {
        this.rec.abort();
      } catch {
        // ignore
      }
    }
    this.isStarting = false;
    this.isListening = false;
  }

  private tryStart(): void {
    if (!this.rec || this.disposed || !this.wantListening) return;
    if (this.isStarting || this.isListening || this.restartTimeout !== null) return;
    this.isStarting = true;
    this.emittedFinals = 0; // a new browser session restarts result indexes at 0
    this.setStatus('starting');
    try {
      this.rec.start();
    } catch (err) {
      const name = err instanceof Error ? err.name : '';
      if (name === 'InvalidStateError') {
        // The browser says a session is already running. Trust it and wait for onstart/onend.
        return;
      }
      this.isStarting = false;
      this.fail(err instanceof Error ? err.message : String(err), false);
      this.scheduleRestart();
    }
  }

  private handleStart(): void {
    this.isStarting = false;
    this.isListening = true;
    this.setStatus('listening');
  }

  private handleResult(e: SpeechResultEventLike): void {
    this.consecutiveFailures = 0;
    let interim = '';
    for (let i = e.resultIndex; i < e.results.length; i++) {
      const res = e.results[i];
      if (!res) continue;
      const text = res[0]?.transcript ?? '';
      if (res.isFinal) {
        if (i >= this.emittedFinals) {
          this.emittedFinals = i + 1;
          const trimmed = text.trim();
          if (trimmed) this.cb.onFinal?.(trimmed);
        }
      } else {
        interim += `${text} `;
      }
    }
    this.cb.onInterim?.(interim.trim());
  }

  private handleError(e: SpeechErrorEventLike): void {
    // Never restart from here: the browser always follows an error with onend.
    if (FATAL_ERRORS.has(e.error)) {
      this.wantListening = false;
      this.fail(e.error === 'not-allowed' || e.error === 'service-not-allowed'
        ? 'Microphone permission denied. Allow mic access for this site, then press Start again.'
        : `Speech recognition unavailable (${e.error}).`, true);
      return;
    }
    if (SILENT_ERRORS.has(e.error)) return;
    this.consecutiveFailures++;
    this.cb.onError?.(`Speech recognition hiccup (${e.error}); reconnecting.`);
  }

  private handleEnd(): void {
    this.isStarting = false;
    this.isListening = false;
    this.cb.onInterim?.('');
    if (this.wantListening && !this.disposed) {
      this.scheduleRestart();
    } else if (this.statusValue !== 'error') {
      this.setStatus('idle');
    }
  }

  private scheduleRestart(): void {
    if (this.restartTimeout !== null || !this.wantListening) return;
    const delay = Math.min(RESTART_MAX_MS, RESTART_BASE_MS * 2 ** this.consecutiveFailures);
    this.restartTimeout = this.timers.setTimeout(() => {
      this.restartTimeout = null;
      this.tryStart();
    }, delay);
  }

  private clearRestart(): void {
    if (this.restartTimeout !== null) {
      this.timers.clearTimeout(this.restartTimeout);
      this.restartTimeout = null;
    }
  }

  private fail(message: string, fatal: boolean): void {
    this.cb.onError?.(message);
    if (fatal) this.setStatus('error');
  }

  private setStatus(s: ListenerStatus): void {
    if (this.statusValue === s) return;
    this.statusValue = s;
    this.cb.onStatus?.(s);
  }
}

/** Browser constructor lookup; returns null on unsupported browsers (Firefox, most Safari configs). */
export function browserRecognizerFactory(): (() => SpeechRecognizerLike) | null {
  if (typeof window === 'undefined') return null;
  const w = window as unknown as { SpeechRecognition?: new () => SpeechRecognizerLike; webkitSpeechRecognition?: new () => SpeechRecognizerLike };
  const Ctor = w.SpeechRecognition ?? w.webkitSpeechRecognition;
  return Ctor ? () => new Ctor() : null;
}
