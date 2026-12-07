import { computeTransitReport, formatTransitBrief, ordinal, signOf, solarHouse } from '../server/astro/ephemeris.js';

// Reference dates checked against published 2026 calendars (moongiant.com for lunations,
// chani.com for Mercury retrograde Oct 24 - Nov 13 2026); the December solstice is 2026-12-21 ~20:50 UTC.
describe('ephemeris', () => {
  const report = computeTransitReport('Scorpio', '2026-10-15', '2026-12-31');
  const find = (prefix: string) => report.events.find((e) => e.id.startsWith(prefix));

  it('finds Mercury retrograde in Scorpio on Oct 24 and direct on Nov 13, 2026', () => {
    expect(find('station-rx-mercury-2026-10-24')?.description).toMatch(/Scorpio/);
    expect(find('station-direct-mercury-2026-11-13')).toBeDefined();
  });

  it('finds the December 2026 New Moon (Dec 9 UTC) and Full Moon (Dec 24 UTC)', () => {
    expect(find('lunation-new-moon-2026-12-09')?.description).toBe('New Moon in Sagittarius');
    expect(find('lunation-full-moon-2026-12-24')?.description).toBe('Full Moon in Cancer');
  });

  it('times the Sun entering Capricorn within a few minutes of the solstice', () => {
    const ingress = find('ingress-sun-capricorn');
    expect(ingress).toBeDefined();
    const solstice = Date.parse('2026-12-21T20:50:00Z');
    expect(Math.abs(Date.parse(ingress!.at) - solstice)).toBeLessThan(10 * 60_000);
    expect(ingress!.solarHouse).toBe(3);
  });

  it('labels solar houses from the reading sign and formats a citable brief', () => {
    expect(solarHouse('Scorpio', 'Scorpio')).toBe(1);
    expect(solarHouse('Libra', 'Scorpio')).toBe(12);
    expect(signOf(359.9)).toBe('Pisces');
    expect(signOf(0)).toBe('Aries');
    expect(ordinal(1)).toBe('1st');
    expect(ordinal(12)).toBe('12th');
    expect(ordinal(22)).toBe('22nd');
    const brief = formatTransitBrief(report);
    expect(brief).toContain('[station-rx-mercury-2026-10-24]');
    expect(report.events.every((e, i, a) => i === 0 || a[i - 1]!.at <= e.at)).toBe(true);
  });

  it('rejects an inverted range', () => {
    expect(() => computeTransitReport('Aries', '2026-12-10', '2026-12-01')).toThrow();
  });
});
