# TLPTOOL: Tarot Light Path script generator and teleprompter

A production tool for the **Tarot Light Path** YouTube channel hosted by **TJ**.

1. **Setup:** pick a sign, a timeframe, a topic, and who the reading is for (a name or `Collective`).
2. **Create Script Intro:** the server computes the real sky for that window (sign changes, retrogrades and
   stations, New and Full Moons, eclipses, exact aspects) with [astronomy-engine](https://github.com/cosinekitty/astronomy),
   then Claude writes TJ's intro from those facts only. Any event the model cites that the ephemeris did not produce
   is flagged in red before you record.
3. **Start Teleprompter:** the script highlights and scrolls as you speak. After the intro, the app listens for the
   13 cards you pull (name plus upright or reversed). Every detection can be undone or edited.
4. **Card 13:** the full 10+ minute reading (about 1,700 to 2,100 words) streams straight into the teleprompter.

## Run it

Requires Node.js 20+ and an Anthropic API key. Voice features need Chrome or Edge.

```bash
npm ci
cp .env.example .env        # then set ANTHROPIC_API_KEY=... in .env
npm run dev                 # http://localhost:3000
```

Optional environment variables (server-side only):

| Variable | Default | Purpose |
|---|---|---|
| `ANTHROPIC_API_KEY` | (required) | Claude API key. Never exposed to the browser. |
| `TLP_MODEL` | `claude-opus-5-5` | Model id for intro and reading. |
| `TLP_EFFORT` | `high` | `low`, `medium`, `high`, `xhigh` or `max`. |
| `PORT` | `3000` | Dev server port. |

Health check: `curl http://localhost:3000/api/health` reports whether the key is configured.

## Test it

```bash
npm run typecheck
npm run lint
npm test            # 83 tests: card parser, speech state machine, spread trigger, word tracker,
                    # ephemeris, payload builders, API handlers, bundle check, typed end-to-end run
npm run build       # typecheck + Vite build + scripts/check-bundle.mjs (fails if the key or SDK reach dist/)
npm run check       # typecheck + lint + test
```

**Manual end-to-end without a microphone:** start the teleprompter, click **Start pulling cards now**, and type
lines into the "Type what you said" box, e.g. `first card the Empress`, `eight of swords reversed`, `the moon`.
Thirteen cards trigger the reading exactly once. The same path is covered by `tests/teleprompter.e2e.test.tsx`.

## Talking to the card listener

- Minor Arcana: say "**rank of suit**": "three of cups", "knight of wands reversed". Common mishearings
  ("two of wants", "night of cups", "ate of coins") are handled inside that phrasing only.
- Major Arcana: distinctive names work anywhere ("the Hierophant"). Everyday words (Sun, Moon, Star, World, Death,
  Strength, Justice, Tower, Devil, Lovers, Fool, Judgement) need a cue: "next card the Moon", "we got Death
  reversed", "then the Sun", or just say the card on its own.
- Say "reversed" right after a card (or on its own within 12 seconds) to flip it.
- Cards are only listened for after the intro, so "the Moon enters Cancer" in your intro never logs a card.

## Known failure mode

**Speech recognition is Chromium-centric and can mishear.** Firefox has no Web Speech API, Safari is unreliable,
and noisy rooms cause misses or wrong cards. The fallbacks are built in: undo last card, edit any slot's card or
orientation, add cards manually, and type speech. If voice is misbehaving mid-recording, switch to manual entry;
the reading still triggers once at card 13.

## Deploy (Vercel)

Set `ANTHROPIC_API_KEY` (and optionally `TLP_MODEL`, `TLP_EFFORT`) in the Vercel project environment. `vercel.json`
builds with `npm run build`, serves `dist/`, and gives `api/reading.ts` up to 300 s and `api/intro.ts` 120 s.
Check your plan's function duration limit; a reading that runs past it ends early and the UI offers **Regenerate**.

## Project rules

See `CLAUDE.md` (architecture, API and speech-safety rules) and `.claude/skills/tlp-script-synthesis/SKILL.md`
(script, spread and card-data rules). `.claude/settings.json` runs typecheck/lint/related tests after every edit by
Claude Code and blocks `rm -rf`, force pushes and `git reset --hard`.
