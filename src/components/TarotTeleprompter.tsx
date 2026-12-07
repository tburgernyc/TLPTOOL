import { memo, useCallback, useEffect, useMemo, useReducer, useRef, useState, type FormEvent } from 'react';
import { useSpeechListener } from '../hooks/useSpeechListener.js';
import { streamReading } from '../lib/api.js';
import type { ReadingSetup } from '../lib/schemas.js';
import { RWS_DICTIONARY, getCardById } from '../tarot/rwsDictionary.js';
import { EMPTY_SPREAD, ROLE_LABELS, ReadingTrigger, SPREAD_SIZE, getSpreadSlotRole, spreadReducer } from '../tarot/spread.js';
import type { CardOrientation } from '../tarot/types.js';
import { advanceCursor, tokenizeScript, type ScriptToken } from '../teleprompter/wordTracker.js';

export type Phase = 'intro' | 'pulling' | 'reading';
type ReadingStatus = 'idle' | 'streaming' | 'done' | 'error';

interface Props {
  setup: ReadingSetup;
  introScript: string;
  astrologyBrief: string;
  onExit: () => void;
}

/** Switch from "intro" to "pulling" automatically once the reader is this close to the end of the intro. */
const INTRO_TAIL_WORDS = 12;
const READING_DIVIDER = '\n\n[PAUSE]\n\n';

const Words = memo(function Words({
  tokens,
  cursor,
  onJump,
  registerRef
}: {
  tokens: ScriptToken[];
  cursor: number;
  onJump: (i: number) => void;
  registerRef: (i: number, el: HTMLSpanElement | null) => void;
}) {
  return (
    <>
      {tokens.map((t) => (
        <span key={t.index}>
          <span
            ref={(el) => registerRef(t.index, el)}
            onClick={() => onJump(t.index)}
            className={`cursor-pointer rounded px-0.5 ${
              t.index === cursor ? 'bg-amber-400 text-zinc-950' : t.index < cursor ? 'text-zinc-500' : t.norm ? 'text-zinc-100' : 'text-amber-300/60'
            }`}
          >
            {t.raw}
          </span>{' '}
        </span>
      ))}
    </>
  );
});

export function TarotTeleprompter({ setup, introScript, astrologyBrief, onExit }: Props) {
  const [script, setScript] = useState(introScript);
  const [cursor, setCursor] = useState(0);
  const [phase, setPhase] = useState<Phase>('intro');
  const [spread, dispatch] = useReducer(spreadReducer, EMPTY_SPREAD);
  const [fontSize, setFontSize] = useState(34);
  const [mirror, setMirror] = useState(false);
  const [scrollMode, setScrollMode] = useState<'voice' | 'auto'>('voice');
  const [scrollSpeed, setScrollSpeed] = useState(40); // px per second in auto mode
  const [paused, setPaused] = useState(true);
  const [readingStatus, setReadingStatus] = useState<ReadingStatus>('idle');
  const [readingError, setReadingError] = useState<string | null>(null);
  const [heardTail, setHeardTail] = useState('');
  const [typed, setTyped] = useState('');
  const [manualCard, setManualCard] = useState(RWS_DICTIONARY[0]!.id);
  const [manualOrientation, setManualOrientation] = useState<CardOrientation>('upright');

  const introTokenCount = useMemo(() => tokenizeScript(introScript).length, [introScript]);
  const tokens = useMemo(() => tokenizeScript(script), [script]);
  const tokensRef = useRef(tokens);
  const cursorRef = useRef(0);
  const phaseRef = useRef<Phase>('intro');
  const wordEls = useRef<Array<HTMLSpanElement | null>>([]);
  const viewportRef = useRef<HTMLDivElement | null>(null);
  const triggerRef = useRef(new ReadingTrigger());
  const abortRef = useRef<AbortController | null>(null);
  const spreadRef = useRef(spread);

  useEffect(() => {
    tokensRef.current = tokens;
  }, [tokens]);
  useEffect(() => {
    phaseRef.current = phase;
  }, [phase]);

  const registerRef = useCallback((i: number, el: HTMLSpanElement | null) => {
    wordEls.current[i] = el;
  }, []);

  const moveCursor = useCallback((next: number) => {
    if (next === cursorRef.current) return;
    cursorRef.current = next;
    setCursor(next);
    if (phaseRef.current === 'intro' && next >= introTokenCount - INTRO_TAIL_WORDS) setPhase('pulling');
  }, [introTokenCount]);

  // Keep the current word about a third of the way down the viewport in voice mode.
  useEffect(() => {
    if (scrollMode !== 'voice') return;
    const el = wordEls.current[cursor];
    const vp = viewportRef.current;
    if (!el || !vp) return;
    vp.scrollTo({ top: Math.max(0, el.offsetTop - vp.clientHeight * 0.33), behavior: 'smooth' });
  }, [cursor, scrollMode]);

  // Auto-scroll mode: constant speed, honors pause.
  useEffect(() => {
    if (scrollMode !== 'auto' || paused) return;
    let raf = 0;
    let last = performance.now();
    const tick = (now: number) => {
      const vp = viewportRef.current;
      if (vp) vp.scrollTop += ((now - last) / 1000) * scrollSpeed;
      last = now;
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [scrollMode, paused, scrollSpeed]);

  const handleHeard = useCallback((text: string, isFinal: boolean) => {
    const next = advanceCursor(tokensRef.current, cursorRef.current, text);
    moveCursor(next);
    if (isFinal && phaseRef.current === 'pulling') dispatch({ type: 'utterance', text, at: Date.now() });
  }, [moveCursor]);

  const onFinal = useCallback((text: string) => {
    setHeardTail(text);
    handleHeard(text, true);
  }, [handleHeard]);

  const listener = useSpeechListener(onFinal);

  // Interim text only moves the highlight; it never logs cards.
  useEffect(() => {
    if (listener.interim) handleHeard(`${heardTail} ${listener.interim}`, false);
  }, [listener.interim, heardTail, handleHeard]);

  const startReading = useCallback(async () => {
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;
    setPhase('reading');
    setReadingStatus('streaming');
    setReadingError(null);
    setScript((prev) => {
      const base = prev.includes(READING_DIVIDER) ? prev.slice(0, prev.indexOf(READING_DIVIDER)) : prev;
      return `${base}${READING_DIVIDER}`;
    });
    try {
      await streamReading(
        {
          setup,
          introScript,
          astrologyBrief,
          pulls: spreadRef.current.pulls.map((p) => ({ slotIndex: p.slotIndex, cardId: p.cardId, orientation: p.orientation }))
        },
        (t) => setScript((prev) => prev + t),
        controller.signal
      );
      if (!controller.signal.aborted) setReadingStatus('done');
    } catch (err) {
      if (controller.signal.aborted) return;
      setReadingStatus('error');
      setReadingError(err instanceof Error ? err.message : String(err));
    }
  }, [setup, introScript, astrologyBrief]);

  useEffect(() => {
    spreadRef.current = spread;
    // Single trigger point for voice AND manual pulls: fires once when the spread first reaches 13.
    if (triggerRef.current.check(spread.pulls.length)) void startReading();
  }, [spread, startReading]);

  useEffect(() => () => abortRef.current?.abort(), []);

  const togglePause = useCallback(() => {
    setPaused((p) => {
      const next = !p;
      if (next) listener.stop();
      else listener.start();
      return next;
    });
  }, [listener]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'SELECT' || tag === 'TEXTAREA') return;
      if (e.code === 'Space') {
        e.preventDefault();
        togglePause();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [togglePause]);

  const submitTyped = (e: FormEvent) => {
    e.preventDefault();
    if (!typed.trim()) return;
    onFinal(typed.trim());
    setTyped('');
  };

  const addManual = (e: FormEvent) => {
    e.preventDefault();
    dispatch({ type: 'manual', cardId: manualCard, orientation: manualOrientation, at: Date.now() });
  };

  const resetAll = () => {
    abortRef.current?.abort();
    triggerRef.current.reset();
    dispatch({ type: 'reset' });
    setScript(introScript);
    cursorRef.current = 0;
    setCursor(0);
    setPhase('intro');
    setReadingStatus('idle');
    setReadingError(null);
  };

  const used = new Set(spread.pulls.map((p) => p.cardId));
  const btn = 'rounded-lg border border-zinc-700 bg-zinc-900 px-3 py-1.5 text-xs text-zinc-200 hover:bg-zinc-800 disabled:opacity-40';

  return (
    <section className="grid gap-3 text-zinc-100">
      <div className="flex flex-wrap items-center gap-2 border-b border-zinc-800 pb-3">
        <button type="button" onClick={togglePause} className="rounded-xl bg-amber-500 px-4 py-2 text-sm font-semibold text-zinc-950 hover:bg-amber-400">
          {paused ? (cursor === 0 ? 'Start (Space)' : 'Resume (Space)') : 'Pause (Space)'}
        </button>
        <span className="rounded-full border border-zinc-700 px-3 py-1 text-xs">
          Mic: {listener.supported ? listener.status : 'not supported in this browser'}
        </span>
        <span className="rounded-full border border-amber-500/40 px-3 py-1 text-xs text-amber-300">
          Phase: {phase === 'intro' ? 'Intro (cards not listened for yet)' : phase === 'pulling' ? 'Pulling cards' : 'Reading'}
        </span>
        {phase === 'intro' && (
          <button type="button" className={btn} onClick={() => setPhase('pulling')}>
            Start pulling cards now
          </button>
        )}
        <label className="flex items-center gap-1 text-xs">
          Size
          <input type="range" min={20} max={64} value={fontSize} onChange={(e) => setFontSize(Number(e.target.value))} />
        </label>
        <button type="button" className={btn} onClick={() => setMirror((m) => !m)}>
          Mirror: {mirror ? 'on' : 'off'}
        </button>
        <button type="button" className={btn} onClick={() => setScrollMode((m) => (m === 'voice' ? 'auto' : 'voice'))}>
          Scroll: {scrollMode === 'voice' ? 'follows voice' : 'auto speed'}
        </button>
        {scrollMode === 'auto' && (
          <label className="flex items-center gap-1 text-xs">
            Speed
            <input type="range" min={10} max={160} value={scrollSpeed} onChange={(e) => setScrollSpeed(Number(e.target.value))} />
          </label>
        )}
        <span className="ml-auto flex gap-2">
          <button type="button" className={btn} onClick={resetAll}>
            Reset spread
          </button>
          <button type="button" className={btn} onClick={onExit}>
            Exit
          </button>
        </span>
      </div>

      {listener.error && <p className="rounded-lg border border-rose-500/40 bg-rose-950/40 p-2 text-xs text-rose-200">{listener.error}</p>}
      {!listener.supported && (
        <p className="rounded-lg border border-amber-500/40 bg-amber-950/30 p-2 text-xs text-amber-100">
          This browser has no Web Speech API. Use Chrome or Edge for voice, or use the typed input and manual card entry below.
        </p>
      )}

      <div
        ref={viewportRef}
        className="relative h-[55vh] overflow-y-auto rounded-2xl border border-zinc-800 bg-black p-8 leading-relaxed"
        style={{ fontSize, transform: mirror ? 'scaleX(-1)' : undefined }}
      >
        <Words tokens={tokens} cursor={cursor} onJump={moveCursor} registerRef={registerRef} />
        {readingStatus === 'streaming' && <span className="animate-pulse text-amber-400"> ▍</span>}
      </div>

      <div className="flex flex-wrap items-center gap-2 text-xs text-zinc-400">
        <span>Heard: {listener.interim || heardTail || '…'}</span>
        {readingStatus === 'streaming' && <span className="text-amber-300">Writing the reading…</span>}
        {readingStatus === 'done' && <span className="text-emerald-300">Reading complete.</span>}
        {readingError && <span className="text-rose-300">{readingError}</span>}
        {spread.pulls.length === SPREAD_SIZE && (readingStatus === 'done' || readingStatus === 'error') && (
          <button type="button" className={btn} onClick={() => void startReading()}>
            Regenerate reading
          </button>
        )}
      </div>

      <form onSubmit={submitTyped} className="flex gap-2">
        <input
          className="flex-1 rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-1.5 text-sm"
          placeholder='Type what you said, e.g. "next card, the Tower reversed" (works in any browser)'
          value={typed}
          onChange={(e) => setTyped(e.target.value)}
        />
        <button type="submit" className={btn}>
          Send as speech
        </button>
      </form>

      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 lg:grid-cols-7">
        {Array.from({ length: SPREAD_SIZE }, (_, i) => {
          const slot = i + 1;
          const pull = spread.pulls.find((p) => p.slotIndex === slot);
          const card = pull ? getCardById(pull.cardId) : undefined;
          return (
            <div key={slot} className={`rounded-xl border p-2 text-xs ${pull ? 'border-amber-500/60 bg-amber-500/10' : 'border-zinc-800 text-zinc-500'}`}>
              <div className="flex justify-between text-[10px] uppercase text-amber-400/90">
                <span>#{slot}</span>
                <span>{slot === 13 ? 'subconscious' : ROLE_LABELS[getSpreadSlotRole(slot)].split('·')[1]?.trim().split(' ')[0]}</span>
              </div>
              {pull && card ? (
                <>
                  <select
                    aria-label={`Card in slot ${slot}`}
                    className="mt-1 w-full rounded border border-zinc-700 bg-zinc-950 text-xs"
                    value={pull.cardId}
                    onChange={(e) => dispatch({ type: 'replace', slotIndex: slot, cardId: e.target.value })}
                  >
                    {RWS_DICTIONARY.map((c) => (
                      <option key={c.id} value={c.id} disabled={c.id !== pull.cardId && used.has(c.id)}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    className="mt-1 text-[11px] capitalize text-zinc-300 underline"
                    onClick={() => dispatch({ type: 'setOrientation', slotIndex: slot, orientation: pull.orientation === 'upright' ? 'reversed' : 'upright' })}
                  >
                    {pull.orientation} ({pull.source})
                  </button>
                </>
              ) : (
                <div className="mt-1">waiting…</div>
              )}
            </div>
          );
        })}
      </div>

      <div className="flex flex-wrap items-center gap-2 text-xs">
        <button type="button" className={btn} disabled={spread.pulls.length === 0} onClick={() => dispatch({ type: 'undo' })}>
          Undo last card
        </button>
        {spread.lastEvent && <span className="text-zinc-400">{spread.lastEvent}</span>}
      </div>

      {spread.pulls.length < SPREAD_SIZE && (
        <form onSubmit={addManual} className="flex flex-wrap items-center gap-2 text-xs">
          <span>Add card #{spread.pulls.length + 1} manually:</span>
          <select className="rounded border border-zinc-700 bg-zinc-950 px-2 py-1" value={manualCard} onChange={(e) => setManualCard(e.target.value)}>
            {RWS_DICTIONARY.map((c) => (
              <option key={c.id} value={c.id} disabled={used.has(c.id)}>
                {c.name}
              </option>
            ))}
          </select>
          <select className="rounded border border-zinc-700 bg-zinc-950 px-2 py-1" value={manualOrientation} onChange={(e) => setManualOrientation(e.target.value as CardOrientation)}>
            <option value="upright">Upright</option>
            <option value="reversed">Reversed</option>
          </select>
          <button type="submit" className={btn}>
            Add card
          </button>
        </form>
      )}
    </section>
  );
}
