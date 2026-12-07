# TLPTOOL: Tarot Light Path production workspace

Web app for the **Tarot Light Path** YouTube channel hosted by **TJ**: setup form → astrology-grounded intro →
voice-following teleprompter that listens for 13 Rider-Waite-Smith cards → card 13 streams a 10+ minute reading.

## Commands
- `npm run dev` (Express + Vite on http://localhost:3000, API routes included)
- `npm run typecheck` · `npm run lint` · `npm test` · `npm run check` (all three)
- `npm run build` (typecheck, Vite build, then `scripts/check-bundle.mjs` fails if server code leaked into `dist/`)

## Layout
- `src/tarot/` card dictionary (78 hand-authored cards), speech parser, spread reducer + reading trigger
- `src/speech/recognitionController.ts` framework-free Web Speech state machine
- `src/teleprompter/wordTracker.ts` spoken-word → script cursor alignment
- `src/components/` React UI; `src/hooks/useSpeechListener.ts` binds the controller to React
- `server/` framework-agnostic handlers, ephemeris (`astro/`), Claude prompts and payload builders (`claude/`)
- `api/*.ts` Vercel functions (thin wrappers over `server/handlers.ts`); `server/dev.ts` mounts the same handlers in Express
- `tests/` Vitest suites; `.claude/skills/tlp-script-synthesis/SKILL.md` holds the script and spread rules

## Voice mandate (every generated script)
Every intro and reading must sound like **TJ**: a well-educated, accomplished mid-30s Black native New Yorker who
resonates naturally with urban Black culture, talking casually, warmly and intimately, like he is with close friends.
Never robotic, preachy, theatrical or "generic fortune teller". Cultural texture is lived-in and sparing, never
caricature, never dialect spelling. The single source of truth is `TJ_SYSTEM_PROMPT` in `server/claude/prompts.ts`;
intro and reading share it. Change the voice there, not in per-task prompts.

## Claude API rules
- Server-side only. `ANTHROPIC_API_KEY` is read in `server/handlers.ts` and nowhere in `src/`. Never add a `VITE_`
  key, `dangerouslyAllowBrowser`, or an SDK import under `src/` (a test and the build check enforce this).
- Use the Messages API (`/v1/messages`) through `@anthropic-ai/sdk`. Model id comes from `TLP_MODEL`
  (default `claude-opus-5-5`), effort from `TLP_EFFORT` (default `high`). Do not hardcode model ids elsewhere.
- Structured payloads use `output_config.format` with `type: "json_schema"` (intro + astrology summary), or strict
  tools (`strict: true`) if tools are ever added. Keep `INTRO_JSON_SCHEMA` and `IntroModelOutputSchema` in sync.
- Long-form scripts stream (`stream: true`) and are relayed to the browser as NDJSON (`ReadingStreamEvent`).
- Adaptive thinking only. Never send `budget_tokens` or `thinking: {type: "disabled"}` (400 on current models).
- Always check `stop_reason` (`refusal`, `max_tokens`) before using output. Server-side `fallbacks: "default"` is on
  for models that support it (see `FALLBACK_MODELS`).
- Astrology comes from `server/astro/ephemeris.ts` (astronomy-engine). The model only narrates computed events and
  cites them by event id; unknown ids are flagged to the user. Never let a prompt invite invented transits.

## Speech recognition safety
- One recognizer per controller. Never allow overlapping `SpeechRecognition.start()` calls.
- Guards: `isStarting`, `isListening`, `restartTimeout`. Only `onend` schedules a restart; `onerror` never does.
  At most one restart timer exists. Fatal errors (`not-allowed`, `audio-capture`) stop auto-restart.
- `dispose()` detaches handlers, clears timers and aborts. Components must dispose on unmount.
- Final results are emitted once per result index per session. Interim text may move the highlight but must
  never log a card.

## Card detection rules
- Only active in the "pulling" phase (after the intro), only on final results.
- Minor Arcana require "<rank> of <suit>". Everyday Major words (sun, moon, star, death...) require a cue.
- A card can appear once. Every detection is undoable/editable. Card 13 triggers the reading exactly once via
  `ReadingTrigger`, whichever of voice or manual gets there first.

## Working rules
- Run `npm run check` before committing; hooks in `.claude/settings.json` run typecheck/lint/related tests after edits.
- `rm -rf`, force pushes and `git reset --hard` are blocked by a PreToolUse hook. Ask the user instead.
- Add a test with every parser, state-machine or payload change. Keep this file under 200 lines.
