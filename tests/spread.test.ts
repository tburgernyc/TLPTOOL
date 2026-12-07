import { CORRECTION_WINDOW_MS, EMPTY_SPREAD, ReadingTrigger, getSpreadSlotRole, spreadReducer, type SpreadAction, type SpreadState } from '../src/tarot/spread.js';

const run = (actions: SpreadAction[], start: SpreadState = EMPTY_SPREAD) => actions.reduce(spreadReducer, start);
const say = (text: string, at = 1_000): SpreadAction => ({ type: 'utterance', text, at });

describe('getSpreadSlotRole', () => {
  it('maps the 13 slots to the five tiers', () => {
    expect([1, 3, 4, 6, 7, 9, 10, 12, 13].map(getSpreadSlotRole)).toEqual([
      'current-situation', 'current-situation', 'unknown-or-to-address', 'unknown-or-to-address',
      'spirits-guidance', 'spirits-guidance', 'future-glimpse', 'future-glimpse', 'bottom-of-deck-subconscious'
    ]);
    expect(() => getSpreadSlotRole(14)).toThrow(RangeError);
  });
});

describe('spreadReducer', () => {
  it('logs voice pulls in order with roles', () => {
    const s = run([say('first card the empress'), say('next card three of cups reversed')]);
    expect(s.pulls.map((p) => [p.slotIndex, p.cardId, p.orientation, p.role])).toEqual([
      [1, 'major-3', 'upright', 'current-situation'],
      [2, 'cups-3', 'reversed', 'current-situation']
    ]);
  });

  it('ignores duplicate mentions of a card already pulled', () => {
    const s = run([say('next card the hermit'), say('the hermit, yeah, the hermit is sitting there'), say('next card the hermit')]);
    expect(s.pulls).toHaveLength(1);
  });

  it('applies a late "reversed" to the most recent voice pull inside the window', () => {
    const s = run([say('next card the tower', 1_000), say('reversed', 3_000)]);
    expect(s.pulls[0]!.orientation).toBe('reversed');
    const late = run([say('next card the tower', 1_000), say('reversed', 1_000 + CORRECTION_WINDOW_MS + 1)]);
    expect(late.pulls[0]!.orientation).toBe('upright');
  });

  it('a repeated card name with an explicit orientation corrects the newest pull only', () => {
    const s = run([say('next card the tower', 1_000), say('next card five of wands', 2_000), say('the tower reversed', 3_000)]);
    expect(s.pulls.map((p) => p.orientation)).toEqual(['upright', 'upright']);
    const t = run([say('next card the tower', 1_000), say('tower reversed', 2_000)]);
    expect(t.pulls[0]!.orientation).toBe('reversed');
  });

  it('supports manual entry, undo, replace and orientation edits', () => {
    let s = run([{ type: 'manual', cardId: 'swords-10', orientation: 'reversed', at: 1 }, say('next card the sun')]);
    expect(s.pulls.map((p) => p.source)).toEqual(['manual', 'voice']);
    s = spreadReducer(s, { type: 'undo' });
    expect(s.pulls).toHaveLength(1);
    s = spreadReducer(s, { type: 'replace', slotIndex: 1, cardId: 'swords-9' });
    expect(s.pulls[0]!.cardId).toBe('swords-9');
    s = spreadReducer(s, { type: 'setOrientation', slotIndex: 1, orientation: 'upright' });
    expect(s.pulls[0]!.orientation).toBe('upright');
    const dup = spreadReducer(s, { type: 'manual', cardId: 'swords-9', orientation: 'upright', at: 2 });
    expect(dup.pulls).toHaveLength(1);
    expect(dup.lastEvent).toMatch(/already/);
  });

  it('never exceeds 13 cards', () => {
    const many = ['ace', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'page', 'knight', 'queen', 'king'];
    const s = run(many.map((r, i) => say(`next card ${r} of cups`, i)));
    expect(s.pulls).toHaveLength(13);
  });
});

describe('ReadingTrigger', () => {
  it('fires exactly once at 13 even when voice and manual race', () => {
    const trigger = new ReadingTrigger();
    let s = EMPTY_SPREAD;
    let fired = 0;
    const ranks = ['ace', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'page', 'knight'];
    for (const [i, r] of ranks.entries()) {
      s = spreadReducer(s, say(`next card ${r} of swords`, i));
      if (trigger.check(s.pulls.length)) fired++;
    }
    // Manual and voice both try to add card 13 in the same tick.
    s = spreadReducer(s, { type: 'manual', cardId: 'major-0', orientation: 'upright', at: 100 });
    if (trigger.check(s.pulls.length)) fired++;
    s = spreadReducer(s, say('next card the magician', 101));
    if (trigger.check(s.pulls.length)) fired++;
    expect(s.pulls).toHaveLength(13);
    expect(s.pulls[12]!.cardId).toBe('major-0');
    expect(fired).toBe(1);

    // Undo and re-add does not re-fire; reset re-arms.
    s = spreadReducer(s, { type: 'undo' });
    s = spreadReducer(s, { type: 'manual', cardId: 'major-1', orientation: 'upright', at: 102 });
    expect(trigger.check(s.pulls.length)).toBe(false);
    trigger.reset();
    expect(trigger.check(s.pulls.length)).toBe(true);
  });
});

describe('typed end-to-end sequence', () => {
  it('a realistic pulling monologue yields the intended 13-card spread', () => {
    const transcript = [
      'alright y\'all let me shuffle, I am going to pull thirteen cards for you',
      'first card, the Empress',
      'then we got the eight of swords reversed',
      'mm okay three of cups',
      'next card the moon',
      'whoa, five of pentacles',
      'reversed',
      'next we got the king of wands',
      'the star',
      'page of cups upright',
      'next card is the ten of wands',
      'Temperance reversed',
      'okay and then the Sun',
      'two of wants',
      'and from the bottom of the deck we have the hanged man reversed'
    ];
    let s = EMPTY_SPREAD;
    const trigger = new ReadingTrigger();
    let fired = 0;
    transcript.forEach((line, i) => {
      s = spreadReducer(s, say(line, i * 2_000));
      if (trigger.check(s.pulls.length)) fired++;
    });
    expect(s.pulls.map((p) => `${p.cardId}:${p.orientation}`)).toEqual([
      'major-3:upright', 'swords-8:reversed', 'cups-3:upright', 'major-18:upright', 'pentacles-5:reversed',
      'wands-14:upright', 'major-17:upright', 'cups-11:upright', 'wands-10:upright', 'major-14:reversed',
      'major-19:upright', 'wands-2:upright', 'major-12:reversed'
    ]);
    expect(s.pulls[12]!.role).toBe('bottom-of-deck-subconscious');
    expect(fired).toBe(1);
  });
});
