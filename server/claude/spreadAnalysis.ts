import { requireCard } from '../../src/tarot/rwsDictionary.js';
import { ROLE_LABELS, getSpreadSlotRole } from '../../src/tarot/spread.js';
import type { CardOrientation, GazeDirection, RwsCard } from '../../src/tarot/types.js';

export interface PullRef {
  slotIndex: number;
  cardId: string;
  orientation: CardOrientation;
}

/** A reversed card is rotated 180°, so left/right and up/down swap. */
export function effectiveGaze(gaze: GazeDirection, orientation: CardOrientation): GazeDirection {
  if (orientation === 'upright') return gaze;
  switch (gaze) {
    case 'toward-viewer-left':
      return 'toward-viewer-right';
    case 'toward-viewer-right':
      return 'toward-viewer-left';
    case 'upward':
      return 'downward';
    case 'downward':
      return 'upward';
    default:
      return gaze;
  }
}

function facesRight(c: RwsCard, o: CardOrientation): boolean {
  return c.gazeConfidence === 'high' && effectiveGaze(c.gaze, o) === 'toward-viewer-right';
}
function facesLeft(c: RwsCard, o: CardOrientation): boolean {
  return c.gazeConfidence === 'high' && effectiveGaze(c.gaze, o) === 'toward-viewer-left';
}

/** Deterministic notes about adjacent cards (N and N+1, laid left to right). */
export function relationalNotes(pulls: PullRef[]): string[] {
  const sorted = [...pulls].sort((a, b) => a.slotIndex - b.slotIndex);
  const notes: string[] = [];
  for (let i = 0; i + 1 < sorted.length; i++) {
    const a = sorted[i]!;
    const b = sorted[i + 1]!;
    const ca = requireCard(a.cardId);
    const cb = requireCard(b.cardId);
    const label = `Cards ${a.slotIndex} → ${b.slotIndex} (${ca.name} → ${cb.name})`;
    const aRight = facesRight(ca, a.orientation);
    const bLeft = facesLeft(cb, b.orientation);
    const aLeft = facesLeft(ca, a.orientation);
    const bRight = facesRight(cb, b.orientation);
    if (aRight && bLeft) notes.push(`${label}: the figures face each other across the gap.`);
    else if (aLeft && bRight) notes.push(`${label}: the figures turn their backs on each other.`);
    else if (aRight) notes.push(`${label}: the figure in card ${a.slotIndex} looks toward card ${b.slotIndex}.`);
    else if (bLeft) notes.push(`${label}: the figure in card ${b.slotIndex} looks back toward card ${a.slotIndex}.`);

    if (a.orientation !== b.orientation) {
      notes.push(`${label}: orientation flips from ${a.orientation} to ${b.orientation}.`);
    }
    const sharedAnimals = ca.animals.length > 0 && cb.animals.length > 0;
    if (sharedAnimals) notes.push(`${label}: animals in both cards (${ca.animals[0]}; ${cb.animals[0]}).`);
    if (ca.suit && ca.suit === cb.suit) notes.push(`${label}: same suit (${ca.suit}) back to back.`);
    if (ca.arcana === 'Major' && cb.arcana === 'Major') notes.push(`${label}: two Major Arcana in a row; big-picture forces.`);
  }
  return notes;
}

export function spreadStats(pulls: PullRef[]): string[] {
  const cards = pulls.map((p) => ({ p, c: requireCard(p.cardId) }));
  const majors = cards.filter(({ c }) => c.arcana === 'Major').length;
  const reversed = pulls.filter((p) => p.orientation === 'reversed').length;
  const suits: Record<string, number> = {};
  const ranks: Record<number, string[]> = {};
  for (const { c } of cards) {
    if (c.suit) {
      suits[c.suit] = (suits[c.suit] ?? 0) + 1;
      (ranks[c.number] ??= []).push(c.name);
    }
  }
  const courts = cards.filter(({ c }) => c.arcana === 'Minor' && c.number >= 11).map(({ c }) => c.name);
  const sunflowerCards = cards.filter(({ c }) => c.sunflowers).map(({ c }) => c.name);
  const animalCards = cards.filter(({ c }) => c.animals.length > 0).map(({ c }) => `${c.name} (${c.animals.join(', ')})`);
  const repeatedRanks = Object.values(ranks).filter((names) => names.length >= 2).map((names) => names.join(' + '));

  const lines = [
    `Major Arcana: ${majors} of 13. Reversed: ${reversed} of 13.`,
    `Suits: ${Object.entries(suits).map(([s, n]) => `${s} ${n}`).join(', ') || 'none'}.`
  ];
  if (courts.length) lines.push(`Court cards (people/personalities): ${courts.join(', ')}.`);
  if (repeatedRanks.length) lines.push(`Repeated numbers: ${repeatedRanks.join('; ')}.`);
  if (sunflowerCards.length) lines.push(`Sunflowers appear in: ${sunflowerCards.join(', ')}.`);
  if (animalCards.length) lines.push(`Animals appear in: ${animalCards.join('; ')}.`);
  return lines;
}

export function describePull(p: PullRef): string {
  const c = requireCard(p.cardId);
  const role = ROLE_LABELS[getSpreadSlotRole(p.slotIndex)];
  const gaze = effectiveGaze(c.gaze, p.orientation);
  const gazeLine =
    c.gazeConfidence === 'high'
      ? `${c.gazeNote}${p.orientation === 'reversed' && gaze !== c.gaze ? ` (Reversed on the table, so that now reads as ${gaze.replace(/-/g, ' ')}.)` : ''}`
      : `${c.gazeNote} (Do not name left or right for this card.)`;
  return [
    `Card ${p.slotIndex} [${role}]: ${c.name}, ${p.orientation.toUpperCase()}`,
    `  Meaning here: ${p.orientation === 'upright' ? c.upright : c.reversed}`,
    `  Image: ${c.visualNotes}`,
    `  Gaze: ${gazeLine}`,
    `  Animals: ${c.animals.length ? c.animals.join(', ') : 'none'} | Sunflowers: ${c.sunflowers ? 'yes' : 'no'}`,
    `  Nature and setting: ${c.natureSymbols.join(', ')}`
  ].join('\n');
}
