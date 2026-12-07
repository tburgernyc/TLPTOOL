import type { IntroResponse } from '../lib/schemas.js';

interface Props {
  intro: IntroResponse;
  script: string;
  onScriptChange: (s: string) => void;
  onStart: () => void;
  onBack: () => void;
}

export function IntroPanel({ intro, script, onScriptChange, onStart, onBack }: Props) {
  const words = script.split(/\s+/).filter(Boolean).length;
  return (
    <section className="grid gap-4">
      {intro.warnings.length > 0 && (
        <div className="rounded-xl border border-amber-500/50 bg-amber-950/40 p-3 text-sm text-amber-100">
          <p className="font-semibold">Check before recording</p>
          <ul className="mt-1 list-disc pl-5">
            {intro.warnings.map((w) => (
              <li key={w}>{w}</li>
            ))}
          </ul>
        </div>
      )}

      <div className="rounded-2xl border border-zinc-800 bg-zinc-900/70 p-4 text-sm text-zinc-300">
        <p className="font-semibold text-amber-300">Sky for this window: {intro.astrology.theme}</p>
        <ul className="mt-2 grid gap-1">
          {intro.astrology.highlights.map((h) => {
            const ev = intro.transits?.events.find((e) => e.id === h.eventId);
            return (
              <li key={h.eventId} className={h.verified ? '' : 'text-rose-300'}>
                {h.verified ? '✓' : '⚠ unverified'} {ev ? `${ev.atLocal}: ${ev.description}. ` : `${h.eventId}: `}
                <span className="text-zinc-400">{h.plainEnglish}</span>
              </li>
            );
          })}
        </ul>
        {intro.transits && (
          <details className="mt-3">
            <summary className="cursor-pointer text-zinc-400">All computed events ({intro.transits.events.length})</summary>
            <ul className="mt-2 max-h-56 overflow-y-auto text-xs text-zinc-400">
              {intro.transits.events.map((e) => (
                <li key={e.id}>
                  {e.atLocal}: {e.description}
                </li>
              ))}
            </ul>
            <p className="mt-2 text-xs text-zinc-500">{intro.transits.source}</p>
          </details>
        )}
      </div>

      <label className="grid gap-1 text-sm text-zinc-300">
        Intro script ({words} words, about {Math.round(words / 147)} min). Edit freely before starting.
        <textarea
          className="min-h-72 rounded-xl border border-zinc-700 bg-zinc-950 p-4 text-base leading-relaxed text-zinc-100"
          value={script}
          onChange={(e) => onScriptChange(e.target.value)}
        />
      </label>

      <div className="flex flex-wrap gap-3">
        <button type="button" onClick={onBack} className="rounded-xl border border-zinc-700 px-4 py-2 text-zinc-300 hover:bg-zinc-800">
          Back to setup
        </button>
        <button type="button" onClick={onStart} className="rounded-xl bg-amber-500 px-5 py-2 font-semibold text-zinc-950 hover:bg-amber-400">
          Start Teleprompter
        </button>
      </div>
      <p className="text-xs text-zinc-500">Written by {intro.model}.</p>
    </section>
  );
}
