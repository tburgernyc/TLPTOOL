import { useRef, useState } from 'react';
import { IntroPanel } from './components/IntroPanel.js';
import { SetupForm } from './components/SetupForm.js';
import { TarotTeleprompter } from './components/TarotTeleprompter.js';
import { requestIntro } from './lib/api.js';
import type { IntroResponse, ReadingSetup } from './lib/schemas.js';

type Stage = 'setup' | 'intro' | 'teleprompter';

/** Plain-text astrology brief handed to the reading request, built only from verified highlights. */
export function astrologyBriefFrom(intro: IntroResponse): string {
  const lines = intro.astrology.highlights
    .filter((h) => h.verified)
    .map((h) => {
      const ev = intro.transits?.events.find((e) => e.id === h.eventId);
      return ev ? `- ${ev.atLocal}: ${ev.description}. ${h.plainEnglish}` : null;
    })
    .filter((l): l is string => l !== null);
  return [`Theme: ${intro.astrology.theme}`, ...lines].join('\n');
}

export function App() {
  const [stage, setStage] = useState<Stage>('setup');
  const [setup, setSetup] = useState<ReadingSetup | null>(null);
  const [intro, setIntro] = useState<IntroResponse | null>(null);
  const [script, setScript] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  const createIntro = async (s: ReadingSetup) => {
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;
    setSetup(s);
    setBusy(true);
    setError(null);
    try {
      const res = await requestIntro(s, controller.signal);
      setIntro(res);
      setScript(res.introScript);
      setStage('intro');
    } catch (err) {
      if (!controller.signal.aborted) setError(err instanceof Error ? err.message : String(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <main className="mx-auto grid max-w-6xl gap-6 p-6">
      <header>
        <h1 className="text-2xl font-semibold text-amber-300">Tarot Light Path</h1>
        <p className="text-sm text-zinc-400">TJ's script intro, voice-following teleprompter, and 13-card reading.</p>
      </header>

      {error && <p className="rounded-xl border border-rose-500/40 bg-rose-950/40 p-3 text-sm text-rose-200">{error}</p>}

      {stage === 'setup' && <SetupForm busy={busy} initial={setup} onSubmit={(s) => void createIntro(s)} />}

      {stage === 'intro' && intro && (
        <IntroPanel intro={intro} script={script} onScriptChange={setScript} onBack={() => setStage('setup')} onStart={() => setStage('teleprompter')} />
      )}

      {stage === 'teleprompter' && intro && setup && (
        <TarotTeleprompter setup={setup} introScript={script} astrologyBrief={astrologyBriefFrom(intro)} onExit={() => setStage('intro')} />
      )}
    </main>
  );
}
