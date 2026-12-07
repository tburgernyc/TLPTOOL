import { detectCards, normalizeSpeech, orientationOnly } from '../src/tarot/cardDetector.js';
import { RWS_DICTIONARY } from '../src/tarot/rwsDictionary.js';

const ids = (text: string) => detectCards(text).map((m) => m.cardId);

describe('normalizeSpeech', () => {
  it('lowercases, strips punctuation and spells out numbers', () => {
    expect(normalizeSpeech("The 8 of Swords, reversed!")).toBe('the eight of swords reversed');
    expect(normalizeSpeech('Queen-of-Cups')).toBe('queen of cups');
  });
});

describe('detectCards', () => {
  it('detects all 78 cards by their canonical names when introduced as a pull', () => {
    for (const card of RWS_DICTIONARY) {
      const found = detectCards(`okay next card is ${card.name}`);
      expect(found.map((m) => m.cardId), card.name).toEqual([card.id]);
      expect(found[0]!.orientation).toBe('upright');
    }
  });

  it('detects all 78 cards reversed', () => {
    for (const card of RWS_DICTIONARY) {
      const found = detectCards(`next card ${card.name} reversed`);
      expect(found.map((m) => `${m.cardId}:${m.orientation}`), card.name).toEqual([`${card.id}:reversed`]);
    }
  });

  it('handles common speech-to-text mishearings inside "X of Y" phrasing', () => {
    expect(ids('two of wants')).toEqual(['wands-2']);
    expect(ids('the night of cups')).toEqual(['cups-12']);
    expect(ids('for of swords')).toEqual(['swords-4']);
    expect(ids('ate of pentacles')).toEqual(['pentacles-8']);
    expect(ids('8 of coins')).toEqual(['pentacles-8']);
    expect(ids('ace of the cups')).toEqual(['cups-1']);
    expect(ids('page of pinnacles')).toEqual(['pentacles-11']);
    expect(ids('we got judgment')).toEqual(['major-20']);
  });

  it('rejects ordinary speech that contains card-like words', () => {
    const sentences = [
      'I went to the store for a cup of coffee last night',
      'the moon is moving through Pisces this week so feelings run deep',
      'you have the strength to walk away from what does not serve you',
      'this is about justice for yourself and nobody else',
      'the sun comes out after the storm every single time',
      'you are a star and the whole world needs to see that',
      'there was a death in the family and a lot of judgment around it',
      'we ate dinner at eight and then we went to the tower records store',
      'two of you are going to feel this one',
      'I want for nothing and I love my cups of tea'
    ];
    for (const s of sentences) expect(ids(s), s).toEqual([]);
  });

  it('finds several cards in one utterance with their own orientations', () => {
    const found = detectCards('we got the Tower reversed then the five of cups upright and the star');
    expect(found.map((m) => `${m.cardId}:${m.orientation}`)).toEqual(['major-16:reversed', 'cups-5:upright', 'major-17:upright']);
  });

  it('reads a reversal said before the card without stealing the previous card\'s reversal', () => {
    expect(detectCards('next card a reversed king of swords').map((m) => m.orientation)).toEqual(['reversed']);
    const pair = detectCards('next card the Hermit reversed queen of wands');
    expect(pair.map((m) => `${m.cardId}:${m.orientation}`)).toEqual(['major-9:reversed', 'wands-13:upright']);
  });

  it('accepts short standalone utterances for everyday major names', () => {
    expect(ids('the moon')).toEqual(['major-18']);
    expect(ids('death reversed')).toEqual(['major-13']);
  });

  it('prefers "wheel of fortune" as one card', () => {
    expect(ids('wheel of fortune upright')).toEqual(['major-10']);
  });
});

describe('orientationOnly', () => {
  it('recognizes short orientation corrections', () => {
    expect(orientationOnly('reversed')).toBe('reversed');
    expect(orientationOnly("that one's upside down")).toBe('reversed');
    expect(orientationOnly('upright')).toBe('upright');
    expect(orientationOnly('and that is how we move through the week reversed')).toBeNull();
  });
});
