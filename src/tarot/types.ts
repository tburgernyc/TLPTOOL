export type Arcana = 'Major' | 'Minor';
export type Suit = 'Wands' | 'Cups' | 'Swords' | 'Pentacles';
export type CardOrientation = 'upright' | 'reversed';

/**
 * Where the main figure's attention points, from the VIEWER's point of view
 * with the card upright. "left"/"right" are the viewer's left/right.
 */
export type GazeDirection =
  | 'toward-viewer'
  | 'toward-viewer-left'
  | 'toward-viewer-right'
  | 'away-from-viewer'
  | 'toward-each-other'
  | 'downward'
  | 'upward'
  | 'inward'
  | 'none';

/**
 * 'high'  = direction is unambiguous in the 1909 Rider-Waite-Smith art and can be stated.
 * 'check' = pose is known but left/right is not certain enough to state on camera;
 *           prompts must describe the pose without naming a side.
 */
export type GazeConfidence = 'high' | 'check';

export interface RwsCard {
  id: string;
  name: string;
  arcana: Arcana;
  suit: Suit | null;
  /** 0-21 for Major Arcana; 1-14 for Minor (11 Page, 12 Knight, 13 Queen, 14 King). */
  number: number;
  /** Extra spoken names beyond the canonical name (e.g. "judgment", "wheel of fortune"). */
  spokenAliases: string[];
  upright: string;
  reversed: string;
  gaze: GazeDirection;
  gazeConfidence: GazeConfidence;
  /** One sentence describing who looks where, in plain words. */
  gazeNote: string;
  animals: string[];
  sunflowers: boolean;
  /** Plants, landscape, water, sky, architecture. */
  natureSymbols: string[];
  visualNotes: string;
}

export type SpreadSlotRole =
  | 'current-situation'
  | 'unknown-or-to-address'
  | 'spirits-guidance'
  | 'future-glimpse'
  | 'bottom-of-deck-subconscious';

export type PullSource = 'voice' | 'manual';

export interface CardPull {
  slotIndex: number; // 1..13
  role: SpreadSlotRole;
  cardId: string;
  orientation: CardOrientation;
  source: PullSource;
  matchedPhrase: string;
  detectedAt: number;
}
