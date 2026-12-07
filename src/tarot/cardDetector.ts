import { RWS_DICTIONARY } from './rwsDictionary.js';
import type { CardOrientation, RwsCard, Suit } from './types.js';

/**
 * Speech-to-card parser.
 *
 * Rules (each one exists to stop a specific false positive):
 * - Minor Arcana only match "<rank> of <suit>" phrasing. Homophones like "to", "for", "ate", "night"
 *   are accepted ONLY inside that frame, so "I went to the store" never becomes Two of anything.
 * - Distinctive Major names ("high priestess", "hierophant", "wheel of fortune") match on their own.
 * - Everyday Major words ("sun", "moon", "star", "world", "death", "strength", "justice", ...) need a
 *   card cue: a cue word shortly before ("got", "pulled", "next", "card", ordinals), an orientation word
 *   right after ("reversed", "upright"), or a short standalone utterance ("the moon", "death reversed").
 */

export interface CardMention {
  cardId: string;
  orientation: CardOrientation;
  /** True when the speaker said "reversed"/"upright" next to the card. */
  orientationExplicit: boolean;
  phrase: string;
  /** Word index of the mention in the normalized utterance. */
  wordIndex: number;
}

const NUMBER_WORDS: Record<string, string> = {
  '0': 'zero', '1': 'one', '2': 'two', '3': 'three', '4': 'four', '5': 'five', '6': 'six', '7': 'seven',
  '8': 'eight', '9': 'nine', '10': 'ten', '11': 'eleven', '12': 'twelve', '13': 'thirteen', '14': 'fourteen',
  '15': 'fifteen', '16': 'sixteen', '17': 'seventeen', '18': 'eighteen', '19': 'nineteen', '20': 'twenty',
  '21': 'twenty one'
};

export function normalizeSpeech(input: string): string {
  return input
    .toLowerCase()
    .replace(/[’'`]/g, '')
    .replace(/[-–—_/]/g, ' ')
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\b\d+\b/g, (d) => NUMBER_WORDS[d] ?? d)
    .replace(/\s+/g, ' ')
    .trim();
}

const RANK_SPOKEN: Record<number, string[]> = {
  1: ['ace', 'aces', 'one'],
  2: ['two', 'to', 'too'],
  3: ['three'],
  4: ['four', 'for', 'fore'],
  5: ['five'],
  6: ['six'],
  7: ['seven'],
  8: ['eight', 'ate'],
  9: ['nine'],
  10: ['ten'],
  11: ['page', 'paige', 'pages'],
  12: ['knight', 'knights', 'night', 'nite'],
  13: ['queen', 'queens'],
  14: ['king', 'kings']
};

const SUIT_SPOKEN: Record<Suit, string[]> = {
  Wands: ['wands', 'wand', 'wants', 'wans', 'rods', 'staves', 'batons'],
  Cups: ['cups', 'cup', 'cops', 'cubs', 'chalices'],
  Swords: ['swords', 'sword', 'sords', 'sores', 'soars', 'blades'],
  Pentacles: ['pentacles', 'pentacle', 'penticals', 'pentacals', 'pinnacles', 'coins', 'coin', 'disks', 'discs']
};

const RANK_LOOKUP = new Map<string, number>();
for (const [rank, words] of Object.entries(RANK_SPOKEN)) for (const w of words) RANK_LOOKUP.set(w, Number(rank));
const SUIT_LOOKUP = new Map<string, Suit>();
for (const [suit, words] of Object.entries(SUIT_SPOKEN) as Array<[Suit, string[]]>) for (const w of words) SUIT_LOOKUP.set(w, suit);

/** Major-arcana words that occur in ordinary speech and therefore need a card cue. */
const COMMON_MAJOR_WORDS = new Set([
  'fool', 'lovers', 'strength', 'justice', 'death', 'devil', 'tower', 'star', 'moon', 'sun', 'world',
  'judgement', 'judgment', 'pope'
]);

const CUE_WORDS = new Set([
  'card', 'cards', 'pulled', 'pull', 'pulling', 'got', 'next', 'number', 'bottom', 'deck', 'drew', 'draw',
  'first', 'second', 'third', 'fourth', 'fifth', 'sixth', 'seventh', 'eighth', 'ninth', 'tenth', 'eleventh',
  'twelfth', 'thirteenth', 'followed', 'heres', 'thats'
]);

const REVERSED_WORDS = new Set(['reversed', 'reverse', 'reversal', 'inverted', 'flipped']);
const UPRIGHT_WORDS = new Set(['upright']);

interface MajorPhrase {
  cardId: string;
  words: string[];
  needsCue: boolean;
}

function stripThe(name: string): string {
  return name.replace(/^the /, '');
}

const MAJOR_PHRASES: MajorPhrase[] = RWS_DICTIONARY.filter((c) => c.arcana === 'Major')
  .flatMap((card: RwsCard) => {
    const names = new Set([stripThe(normalizeSpeech(card.name)), ...card.spokenAliases.map((a) => stripThe(normalizeSpeech(a)))]);
    return [...names].map((n) => {
      const words = n.split(' ');
      return { cardId: card.id, words, needsCue: words.length === 1 && COMMON_MAJOR_WORDS.has(n) };
    });
  })
  // Longest phrases first so "wheel of fortune" wins over shorter overlaps.
  .sort((a, b) => b.words.length - a.words.length);

function minorId(suit: Suit, rank: number): string {
  return `${suit.toLowerCase()}-${rank}`;
}

interface RawMatch {
  cardId: string;
  start: number; // word index, inclusive
  end: number; // word index, exclusive
  needsCue: boolean;
}

function findMinor(words: string[]): RawMatch[] {
  const out: RawMatch[] = [];
  for (let i = 0; i + 2 < words.length; i++) {
    const rank = RANK_LOOKUP.get(words[i]!);
    if (rank === undefined || words[i + 1] !== 'of') continue;
    let suitIdx = i + 2;
    if (words[suitIdx] === 'the') suitIdx++;
    const suit = SUIT_LOOKUP.get(words[suitIdx] ?? '');
    if (!suit) continue;
    out.push({ cardId: minorId(suit, rank), start: i, end: suitIdx + 1, needsCue: false });
  }
  return out;
}

function findMajor(words: string[]): RawMatch[] {
  const out: RawMatch[] = [];
  for (const phrase of MAJOR_PHRASES) {
    const n = phrase.words.length;
    for (let i = 0; i + n <= words.length; i++) {
      let ok = true;
      for (let k = 0; k < n; k++) {
        if (words[i + k] !== phrase.words[k]) {
          ok = false;
          break;
        }
      }
      if (ok) out.push({ cardId: phrase.cardId, start: i, end: i + n, needsCue: phrase.needsCue });
    }
  }
  return out;
}

/** Weak cues that only count directly before the card: "then the Sun", "and Death". */
const ADJACENT_CUES = new Set(['then', 'and', 'now', 'plus']);

function hasCue(words: string[], m: RawMatch): boolean {
  if (words.length <= 4) return true; // short standalone utterance, e.g. "the moon reversed"
  const before = words[m.start - 1];
  const beforeThe = before === 'the' ? words[m.start - 2] : before;
  if (beforeThe && ADJACENT_CUES.has(beforeThe)) return true;
  for (let k = Math.max(0, m.start - 5); k < m.start; k++) if (CUE_WORDS.has(words[k]!)) return true;
  for (let k = m.end; k < Math.min(words.length, m.end + 3); k++) {
    const w = words[k]!;
    if (REVERSED_WORDS.has(w) || UPRIGHT_WORDS.has(w) || (w === 'upside' && words[k + 1] === 'down')) return true;
  }
  return false;
}

function orientationAround(
  words: string[],
  m: RawMatch,
  nextStart: number,
  claimed: Set<number>
): { orientation: CardOrientation; explicit: boolean } {
  const limit = Math.min(words.length, m.end + 4, nextStart);
  for (let k = m.end; k < limit; k++) {
    const w = words[k]!;
    if (REVERSED_WORDS.has(w) || (w === 'upside' && words[k + 1] === 'down')) {
      claimed.add(k);
      return { orientation: 'reversed', explicit: true };
    }
    if (UPRIGHT_WORDS.has(w)) {
      claimed.add(k);
      return { orientation: 'upright', explicit: true };
    }
  }
  // "a reversed five of cups" / "the reversed tower"
  for (let k = m.start - 1; k >= Math.max(0, m.start - 2); k--) {
    if (claimed.has(k)) break;
    const w = words[k]!;
    if (REVERSED_WORDS.has(w)) return { orientation: 'reversed', explicit: true };
    if (UPRIGHT_WORDS.has(w)) return { orientation: 'upright', explicit: true };
  }
  return { orientation: 'upright', explicit: false };
}

/** Every card mention in one finalized utterance, in spoken order. Pure and deterministic. */
export function detectCards(utterance: string): CardMention[] {
  const normalized = normalizeSpeech(utterance);
  if (!normalized) return [];
  const words = normalized.split(' ');

  const candidates = [...findMinor(words), ...findMajor(words)].sort(
    (a, b) => a.start - b.start || b.end - b.start - (a.end - a.start)
  );

  // Drop overlaps (keep the earliest, longest match). An everyday Major word also counts as cued when it
  // follows another card within a few words, e.g. "the Tower, the five of cups and the Star".
  const kept: RawMatch[] = [];
  let lastEnd = -1;
  for (const m of candidates) {
    if (m.start < lastEnd) continue;
    if (m.needsCue && !hasCue(words, m)) {
      const prev = kept.at(-1);
      if (!prev || m.start - prev.end > 6) continue;
    }
    kept.push(m);
    lastEnd = m.end;
  }

  const claimed = new Set<number>();
  return kept.map((m, idx) => {
    const nextStart = kept[idx + 1]?.start ?? words.length;
    const { orientation, explicit } = orientationAround(words, m, nextStart, claimed);
    return {
      cardId: m.cardId,
      orientation,
      orientationExplicit: explicit,
      phrase: words.slice(m.start, m.end).join(' '),
      wordIndex: m.start
    };
  });
}

/** True when an utterance is only an orientation correction, e.g. "reversed" or "that one's reversed". */
export function orientationOnly(utterance: string): CardOrientation | null {
  const words = normalizeSpeech(utterance).split(' ').filter(Boolean);
  if (words.length === 0 || words.length > 5) return null;
  if (words.some((w) => REVERSED_WORDS.has(w)) || normalizeSpeech(utterance).includes('upside down')) return 'reversed';
  if (words.some((w) => UPRIGHT_WORDS.has(w))) return 'upright';
  return null;
}
