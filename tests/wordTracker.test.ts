import { advanceCursor, tokenizeScript } from '../src/teleprompter/wordTracker.js';

const SCRIPT = 'Welcome back to Tarot Light Path. I am TJ, and today we are talking love for the Scorpio collective. [PAUSE] Grab your coffee, because the sky is busy.';
const tokens = tokenizeScript(SCRIPT);
const indexOf = (word: string) => tokens.findIndex((t) => t.norm === word);

describe('wordTracker', () => {
  it('marks stage directions as unspoken', () => {
    expect(tokens.find((t) => t.raw === '[PAUSE]')!.norm).toBe('');
  });

  it('advances on a two-word match and never goes backwards', () => {
    const c1 = advanceCursor(tokens, 0, 'welcome back to tarot light path');
    expect(c1).toBe(indexOf('path') + 1);
    expect(advanceCursor(tokens, c1, 'welcome back')).toBe(c1);
  });

  it('tolerates ad-libs and skipped words', () => {
    const c = advanceCursor(tokens, 0, 'uh welcome welcome y\'all back to tarot light path');
    expect(c).toBe(indexOf('path') + 1);
    const skipped = advanceCursor(tokens, c, 'and today we are talking love');
    expect(skipped).toBe(indexOf('love') + 1);
  });

  it('does not jump on a single common word', () => {
    expect(advanceCursor(tokens, 0, 'the')).toBe(0);
    expect(advanceCursor(tokens, 0, 'and')).toBe(0);
  });

  it('accepts one long unique word', () => {
    expect(advanceCursor(tokens, 0, 'scorpio')).toBe(indexOf('scorpio') + 1);
  });

  it('crosses stage directions and tolerates a one-letter slip', () => {
    const start = indexOf('collective') + 1;
    expect(advanceCursor(tokens, start, 'grab your coffees')).toBe(indexOf('coffee') + 1);
  });
});
