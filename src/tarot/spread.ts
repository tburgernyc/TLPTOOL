import { detectCards, orientationOnly } from './cardDetector.js';
import { getCardById } from './rwsDictionary.js';
import type { CardOrientation, CardPull, SpreadSlotRole } from './types.js';

export const SPREAD_SIZE = 13;

export function getSpreadSlotRole(slotIndex: number): SpreadSlotRole {
  if (slotIndex >= 1 && slotIndex <= 3) return 'current-situation';
  if (slotIndex >= 4 && slotIndex <= 6) return 'unknown-or-to-address';
  if (slotIndex >= 7 && slotIndex <= 9) return 'spirits-guidance';
  if (slotIndex >= 10 && slotIndex <= 12) return 'future-glimpse';
  if (slotIndex === 13) return 'bottom-of-deck-subconscious';
  throw new RangeError(`Slot ${slotIndex} is outside the 13-card spread`);
}

export const ROLE_LABELS: Record<SpreadSlotRole, string> = {
  'current-situation': 'Cards 1-3 · Current situation',
  'unknown-or-to-address': 'Cards 4-6 · Unknown / needs addressing',
  'spirits-guidance': "Cards 7-9 · Spirit's guidance",
  'future-glimpse': 'Cards 10-12 · Future glimpse / heed',
  'bottom-of-deck-subconscious': 'Card 13 · Bottom of the deck (subconscious)'
};

export interface SpreadState {
  pulls: CardPull[];
  /** Human-readable log of what the reducer did with the last action (shown in the UI). */
  lastEvent: string | null;
}

export const EMPTY_SPREAD: SpreadState = { pulls: [], lastEvent: null };

export type SpreadAction =
  | { type: 'utterance'; text: string; at: number }
  | { type: 'manual'; cardId: string; orientation: CardOrientation; at: number }
  | { type: 'undo' }
  | { type: 'replace'; slotIndex: number; cardId: string }
  | { type: 'setOrientation'; slotIndex: number; orientation: CardOrientation }
  | { type: 'reset' };

/** Window in which "reversed" said on its own, or a repeated card name, corrects the last pull. */
export const CORRECTION_WINDOW_MS = 12_000;

function appendPull(
  pulls: CardPull[],
  cardId: string,
  orientation: CardOrientation,
  source: CardPull['source'],
  phrase: string,
  at: number
): CardPull[] {
  const slotIndex = pulls.length + 1;
  return [...pulls, { slotIndex, role: getSpreadSlotRole(slotIndex), cardId, orientation, source, matchedPhrase: phrase, detectedAt: at }];
}

function cardName(id: string): string {
  return getCardById(id)?.name ?? id;
}

export function spreadReducer(state: SpreadState, action: SpreadAction): SpreadState {
  switch (action.type) {
    case 'reset':
      return EMPTY_SPREAD;

    case 'undo': {
      const last = state.pulls.at(-1);
      if (!last) return state;
      return { pulls: state.pulls.slice(0, -1), lastEvent: `Removed card #${last.slotIndex} (${cardName(last.cardId)})` };
    }

    case 'replace': {
      if (!getCardById(action.cardId)) return state;
      const clash = state.pulls.find((p) => p.cardId === action.cardId && p.slotIndex !== action.slotIndex);
      if (clash) return { ...state, lastEvent: `${cardName(action.cardId)} is already in slot #${clash.slotIndex}` };
      return {
        pulls: state.pulls.map((p) => (p.slotIndex === action.slotIndex ? { ...p, cardId: action.cardId, source: 'manual', matchedPhrase: 'manual edit' } : p)),
        lastEvent: `Slot #${action.slotIndex} set to ${cardName(action.cardId)}`
      };
    }

    case 'setOrientation':
      return {
        pulls: state.pulls.map((p) => (p.slotIndex === action.slotIndex ? { ...p, orientation: action.orientation } : p)),
        lastEvent: `Slot #${action.slotIndex} marked ${action.orientation}`
      };

    case 'manual': {
      if (state.pulls.length >= SPREAD_SIZE) return state;
      if (!getCardById(action.cardId)) return state;
      if (state.pulls.some((p) => p.cardId === action.cardId)) {
        return { ...state, lastEvent: `${cardName(action.cardId)} is already in the spread` };
      }
      return {
        pulls: appendPull(state.pulls, action.cardId, action.orientation, 'manual', 'manual entry', action.at),
        lastEvent: `Card #${state.pulls.length + 1}: ${cardName(action.cardId)} (${action.orientation}, manual)`
      };
    }

    case 'utterance': {
      let pulls = state.pulls;
      const events: string[] = [];
      const mentions = detectCards(action.text);
      const last = pulls.at(-1);

      if (mentions.length === 0) {
        const orient = orientationOnly(action.text);
        if (orient && last && last.source === 'voice' && action.at - last.detectedAt <= CORRECTION_WINDOW_MS && last.orientation !== orient) {
          pulls = pulls.map((p) => (p === last ? { ...p, orientation: orient } : p));
          return { pulls, lastEvent: `Card #${last.slotIndex} corrected to ${orient}` };
        }
        return state;
      }

      for (const m of mentions) {
        const existing = pulls.find((p) => p.cardId === m.cardId);
        if (existing) {
          // A repeat of the most recent card can carry a late orientation ("the Tower... yeah, Tower reversed").
          const newest = pulls.at(-1);
          if (
            newest === existing &&
            m.orientationExplicit &&
            existing.orientation !== m.orientation &&
            action.at - existing.detectedAt <= CORRECTION_WINDOW_MS
          ) {
            pulls = pulls.map((p) => (p === existing ? { ...p, orientation: m.orientation } : p));
            events.push(`Card #${existing.slotIndex} corrected to ${m.orientation}`);
          }
          continue; // duplicates are ignored: a card can only come out of the deck once
        }
        if (pulls.length >= SPREAD_SIZE) break;
        pulls = appendPull(pulls, m.cardId, m.orientation, 'voice', m.phrase, action.at);
        events.push(`Card #${pulls.length}: ${cardName(m.cardId)} (${m.orientation})`);
      }

      if (pulls === state.pulls) return state;
      return { pulls, lastEvent: events.join(' · ') || state.lastEvent };
    }
  }
}

/**
 * Fires exactly once when the spread first reaches 13 cards, whichever path (voice or manual) got it there.
 * Undoing card 13 after firing does not re-arm it; call reset() for a new reading.
 */
export class ReadingTrigger {
  private fired = false;

  check(pullCount: number): boolean {
    if (this.fired || pullCount < SPREAD_SIZE) return false;
    this.fired = true;
    return true;
  }

  get hasFired(): boolean {
    return this.fired;
  }

  reset(): void {
    this.fired = false;
  }
}
