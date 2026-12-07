---
name: tlp-script-synthesis
description: Rules for writing or changing Tarot Light Path intro and 13-card reading scripts, prompts, card data or spread logic in TLPTOOL. Use when editing server/claude/*, src/tarot/*, or reviewing generated scripts.
---

# Tarot Light Path script synthesis

## Voice
TJ: well-educated, accomplished, mid-30s Black native New Yorker. Casual, warm, intimate, like talking to close
friends late at night. Honest first, supportive always. Natural New York rhythm, contractions, short spoken
sentences. Cultural texture lived-in and sparing; never caricature, never dialect spelling, never stacked slang.
Never robotic, preachy, theatrical, or a generic fortune teller. No guarantees about health, money, legal outcomes
or another person's private feelings.

Format: plain spoken paragraphs for a teleprompter. No headings, bullets, markdown or emojis. The only stage
direction is `[PAUSE]`, used sparingly. Say numbers and card names the way TJ would out loud.

## Intro (Stage 1), 350-550 words
1. Cold-open hook aimed at the topic and the person or sign.
2. Welcome to Tarot Light Path; TJ introduces himself.
3. Who it is for (a name, or the sign's collective: Sun, Moon, Rising), the topic, the timeframe.
4. Astrology from the computed sky data ONLY. Pick 3-6 events that matter for this sign and topic: ingresses
   (especially into the sign's 1st, 5th, 7th, 10th solar houses), stations and retrogrades, New/Full Moons,
   eclipses, tight aspects. Give dates naturally. Cite each by event id in `astrology_summary.highlights`.
5. TJ picks up the deck and starts shuffling. End right there. Do not name or pull any card.
If sky data is unavailable: mention no specific transit, date or retrograde.

## Reading (Stage 3), 1,700-2,100 words (10+ minutes at 145-150 wpm)
Spread, cards laid left to right in pull order:
- Cards 1-3: current situation around the topic.
- Cards 4-6: what is unknown or needs to be addressed.
- Cards 7-9: Spirit's guidance; direction and information that positively impact the topic.
- Cards 10-12: glimpse into the future; what to focus on or heed as a warning for the best outcome.
- Card 13 (bottom of the deck): subconscious theme under everything. Reveal it as the bottom card, weave it into
  one or two earlier moments where it sharpens clarity, and bring it home in the close.
Close: clear takeaway, one practical action for the timeframe, a comment prompt, Tarot Light Path sign-off.

## Intuitive and visual analysis
- Read in sequence as a story. Explain how each card reinforces, challenges or shifts its neighbors, inside a tier
  and across tier boundaries (3→4, 6→7, 9→10, 12→13).
- Upright vs reversed matters; call out when orientation flips between neighbors.
- Use the card data's RWS imagery: sunflowers (The Sun, Queen of Wands), animals (dogs, wolf, crayfish, lions,
  horses, cats, birds, sphinxes, rams, falcon, fish, dove, rabbit...), landscape, and gaze.
- Gaze: state left/right only when `gazeConfidence` is `high`. A reversed card is rotated 180°, so left/right and
  up/down swap (`effectiveGaze`). Card N+1 sits to the right of card N: a figure facing right looks toward the next
  card; facing left, back toward the previous one. `relationalNotes()` computes these; use them, do not guess.

## Card data rules (`src/tarot/rwsDictionary.ts`)
- 78 cards, each authored individually from the 1909 Pamela Colman Smith art. No per-rank templates.
- Directions are the VIEWER's left/right with the card upright. If unsure, set `gazeConfidence: 'check'` and
  describe the pose without a side. Spot-check 'check' cards against a physical deck before promoting them.
- Animals list only living creatures or creature carvings that are visibly drawn (a city wall is not an animal).
- `tests/rwsDictionary.test.ts` must stay green (78 unique ids, no empty fields, unique visuals per card).

## Speech parsing rules (`src/tarot/cardDetector.ts`)
- Minor Arcana only as "<rank> of <suit>"; homophones (to/too, for, ate, night, wants, cops, sores) only inside that
  frame. Everyday Major words need a cue (got, pulled, next, card, ordinals, "then the", orientation after, or a
  short standalone utterance). Add a false-positive test sentence for every new alias.
