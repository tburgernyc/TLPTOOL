import { normalizeSpeech } from '../tarot/cardDetector.js';

export interface ScriptToken {
  index: number;
  raw: string;
  norm: string;
}

/** Bracketed stage directions like [PAUSE] are shown but never need to be spoken. */
const STAGE_DIRECTION = /^\[.*\]$/;

export function tokenizeScript(text: string): ScriptToken[] {
  return text
    .split(/\s+/)
    .filter(Boolean)
    .map((raw, index) => ({ index, raw, norm: STAGE_DIRECTION.test(raw) ? '' : normalizeSpeech(raw).replace(/\s+/g, '') }));
}

function spokenWords(text: string): string[] {
  return normalizeSpeech(text).split(' ').filter(Boolean);
}

function similar(a: string, b: string): boolean {
  if (!a || !b) return false;
  if (a === b) return true;
  // Tolerate one-letter STT slips on longer words ("blessings" / "blessing").
  if (a.length >= 5 && b.length >= 5 && Math.abs(a.length - b.length) <= 1) {
    let i = 0;
    while (i < a.length && a[i] === b[i]) i++;
    const restA = a.slice(i + (a.length >= b.length ? 1 : 0));
    const restB = b.slice(i + (b.length >= a.length ? 1 : 0));
    return restA === restB;
  }
  return false;
}

export interface TrackOptions {
  /** How many script tokens ahead of the cursor we search. */
  lookahead?: number;
  /** How many trailing spoken words we try to align. */
  window?: number;
}

/**
 * Returns the new cursor (index of the next word to speak). Never moves backwards.
 *
 * Aligns the tail of what was heard against the script ahead of the cursor and accepts a position when
 * at least two consecutive words agree, or one long (6+ letter) word that appears only once in the window.
 * This tolerates skipped words, ad-libs, and filler without jumping on "the", "and", "you".
 */
export function advanceCursor(tokens: ScriptToken[], cursor: number, heard: string, opts: TrackOptions = {}): number {
  const lookahead = opts.lookahead ?? 40;
  const windowSize = opts.window ?? 6;
  const words = spokenWords(heard).slice(-windowSize);
  if (words.length === 0 || tokens.length === 0) return cursor;

  const start = Math.max(0, cursor);
  const end = Math.min(tokens.length, start + lookahead);
  // Indexes of speakable tokens in the search window.
  const idx: number[] = [];
  for (let i = start; i < end; i++) if (tokens[i]!.norm) idx.push(i);
  if (idx.length === 0) return cursor;

  let best = -1;
  let bestRun = 0;
  for (let p = 0; p < idx.length; p++) {
    // Count how many heard words (from the end) match the script ending at idx[p].
    let run = 0;
    while (run < words.length && p - run >= 0 && similar(tokens[idx[p - run]!]!.norm, words[words.length - 1 - run]!)) run++;
    if (run > bestRun) {
      // strictly greater keeps the earliest (closest to the cursor) position on ties
      bestRun = run;
      best = idx[p]!;
    }
  }

  if (best === -1) return cursor;
  if (bestRun >= 2) return Math.max(cursor, best + 1);

  const lastWord = words[words.length - 1]!;
  if (bestRun === 1 && lastWord.length >= 6) {
    const occurrences = idx.filter((i) => similar(tokens[i]!.norm, lastWord)).length;
    if (occurrences === 1) return Math.max(cursor, best + 1);
  }
  return cursor;
}
