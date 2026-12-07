import { useState, type FormEvent } from 'react';
import { MAX_RANGE_DAYS, ReadingSetupSchema, ZODIAC_SIGNS, type ReadingSetup, type ZodiacSign } from '../lib/schemas.js';

const TOPICS = ['Love', 'Career', 'Money', 'Alignment', 'Personal shift', 'Healing', 'Family'];

function todayIso(offsetDays = 0): string {
  const d = new Date();
  d.setDate(d.getDate() + offsetDays);
  const local = new Date(d.getTime() - d.getTimezoneOffset() * 60_000);
  return local.toISOString().slice(0, 10);
}

interface Props {
  busy: boolean;
  initial?: ReadingSetup | null;
  onSubmit: (setup: ReadingSetup) => void;
}

const field = 'w-full rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2 text-zinc-100 focus:border-amber-400 focus:outline-none';

export function SetupForm({ busy, initial, onSubmit }: Props) {
  const [sign, setSign] = useState<ZodiacSign>(initial?.sign ?? 'Aries');
  const [start, setStart] = useState(initial?.start ?? todayIso());
  const [end, setEnd] = useState(initial?.end ?? todayIso(14));
  const [topic, setTopic] = useState(initial?.topic ?? 'Love');
  const [readingFor, setReadingFor] = useState(initial?.readingFor ?? 'Collective');
  const [error, setError] = useState<string | null>(null);

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const parsed = ReadingSetupSchema.safeParse({ sign, start, end, topic, readingFor });
    if (!parsed.success) {
      setError(parsed.error.issues.map((i) => i.message).join('. '));
      return;
    }
    setError(null);
    onSubmit(parsed.data);
  };

  return (
    <form onSubmit={submit} className="grid gap-4 rounded-2xl border border-amber-500/20 bg-zinc-900/70 p-6 sm:grid-cols-2">
      <label className="grid gap-1 text-sm text-zinc-300">
        Astrological sign
        <select className={field} value={sign} onChange={(e) => setSign(e.target.value as ZodiacSign)}>
          {ZODIAC_SIGNS.map((s) => (
            <option key={s}>{s}</option>
          ))}
        </select>
      </label>
      <label className="grid gap-1 text-sm text-zinc-300">
        Reading for (a name, or "Collective")
        <input className={field} value={readingFor} onChange={(e) => setReadingFor(e.target.value)} maxLength={80} />
      </label>
      <label className="grid gap-1 text-sm text-zinc-300">
        Timeframe start
        <input type="date" className={field} value={start} onChange={(e) => setStart(e.target.value)} required />
      </label>
      <label className="grid gap-1 text-sm text-zinc-300">
        Timeframe end (max {MAX_RANGE_DAYS} days)
        <input type="date" className={field} value={end} onChange={(e) => setEnd(e.target.value)} required />
      </label>
      <label className="grid gap-1 text-sm text-zinc-300 sm:col-span-2">
        Reading topic
        <input className={field} list="tlp-topics" value={topic} onChange={(e) => setTopic(e.target.value)} maxLength={120} />
        <datalist id="tlp-topics">
          {TOPICS.map((t) => (
            <option key={t} value={t} />
          ))}
        </datalist>
      </label>
      {error && <p className="text-sm text-rose-300 sm:col-span-2">{error}</p>}
      <button
        type="submit"
        disabled={busy}
        className="rounded-xl bg-amber-500 px-5 py-3 font-semibold text-zinc-950 transition hover:bg-amber-400 disabled:opacity-50 sm:col-span-2"
      >
        {busy ? 'Reading the sky and writing the intro…' : 'Create Script Intro'}
      </button>
    </form>
  );
}
