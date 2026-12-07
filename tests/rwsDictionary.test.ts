import { RWS_DICTIONARY, getCardById } from '../src/tarot/rwsDictionary.js';

describe('RWS dictionary', () => {
  it('has 78 cards with unique ids and names', () => {
    expect(RWS_DICTIONARY).toHaveLength(78);
    expect(new Set(RWS_DICTIONARY.map((c) => c.id)).size).toBe(78);
    expect(new Set(RWS_DICTIONARY.map((c) => c.name)).size).toBe(78);
  });

  it('has 22 Major Arcana and 14 cards in each suit', () => {
    expect(RWS_DICTIONARY.filter((c) => c.arcana === 'Major')).toHaveLength(22);
    for (const suit of ['Wands', 'Cups', 'Swords', 'Pentacles'] as const) {
      const cards = RWS_DICTIONARY.filter((c) => c.suit === suit);
      expect(cards.map((c) => c.number)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14]);
    }
  });

  it('has no empty text fields on any card', () => {
    for (const c of RWS_DICTIONARY) {
      expect(c.name.length).toBeGreaterThan(3);
      for (const field of [c.upright, c.reversed, c.gazeNote, c.visualNotes]) {
        expect(field.trim().length, `${c.id}`).toBeGreaterThan(10);
      }
      expect(c.natureSymbols.length, `${c.id} natureSymbols`).toBeGreaterThan(0);
      expect(c.upright).not.toEqual(c.reversed);
    }
  });

  it('is authored per card, not templated per rank', () => {
    const visuals = RWS_DICTIONARY.map((c) => c.visualNotes);
    const uprights = RWS_DICTIONARY.map((c) => c.upright);
    expect(new Set(visuals).size).toBe(78);
    expect(new Set(uprights).size).toBe(78);
  });

  it('encodes key RWS motifs', () => {
    const sunflowerIds = RWS_DICTIONARY.filter((c) => c.sunflowers).map((c) => c.id).sort();
    expect(sunflowerIds).toEqual(['major-19', 'wands-13']);
    expect(getCardById('wands-13')!.animals.join(' ')).toMatch(/black cat/);
    expect(getCardById('major-18')!.animals.join(' ')).toMatch(/wolf/);
    expect(getCardById('major-18')!.animals.join(' ')).toMatch(/crayfish/);
    expect(getCardById('cups-1')!.animals.join(' ')).toMatch(/dove/);
    expect(getCardById('pentacles-9')!.animals.join(' ')).toMatch(/falcon/);
    expect(getCardById('pentacles-10')!.animals.join(' ')).toMatch(/dogs/);
    expect(getCardById('pentacles-4')!.animals).toEqual([]);
    expect(getCardById('major-9')!.gaze).toBe('toward-viewer-left');
  });
});
