import * as Astronomy from 'astronomy-engine';
import { ZODIAC_SIGNS, type PlanetPosition, type TransitEvent, type TransitReport, type ZodiacSign } from '../../src/lib/schemas.js';

/**
 * Deterministic transit computation for a sign and date range.
 * Geocentric, tropical zodiac, true ecliptic of date (astronomy-engine, VSOP87 + lunar theory),
 * accurate to well under a degree, which is far finer than the sign/aspect granularity used here.
 * Times are reported in UTC and New York local time.
 */

const BODIES = [
  Astronomy.Body.Sun,
  Astronomy.Body.Moon,
  Astronomy.Body.Mercury,
  Astronomy.Body.Venus,
  Astronomy.Body.Mars,
  Astronomy.Body.Jupiter,
  Astronomy.Body.Saturn,
  Astronomy.Body.Uranus,
  Astronomy.Body.Neptune,
  Astronomy.Body.Pluto
] as const;

/** Bodies used for ingress, station and aspect searches (the Moon changes sign every ~2.5 days: too noisy). */
const SLOW_BODIES = BODIES.filter((b) => b !== Astronomy.Body.Moon);
const RETRO_CAPABLE = SLOW_BODIES.filter((b) => b !== Astronomy.Body.Sun);

const ASPECTS: Array<{ name: string; angle: number }> = [
  { name: 'conjunct', angle: 0 },
  { name: 'sextile', angle: 60 },
  { name: 'square', angle: 90 },
  { name: 'trine', angle: 120 },
  { name: 'opposite', angle: 180 }
];

/** Pairs worth narrating: anything involving a personal planet plus the outer-planet pairs. Skips Sun-Mercury/Venus (they never aspect meaningfully). */
function aspectPairs(): Array<[Astronomy.Body, Astronomy.Body]> {
  const pairs: Array<[Astronomy.Body, Astronomy.Body]> = [];
  for (let i = 0; i < SLOW_BODIES.length; i++) {
    for (let j = i + 1; j < SLOW_BODIES.length; j++) {
      const a = SLOW_BODIES[i]!;
      const b = SLOW_BODIES[j]!;
      if (a === Astronomy.Body.Sun && (b === Astronomy.Body.Mercury || b === Astronomy.Body.Venus)) continue;
      if (a === Astronomy.Body.Mercury && b === Astronomy.Body.Venus) continue;
      pairs.push([a, b]);
    }
  }
  return pairs;
}

const DAY_MS = 86_400_000;

export function eclipticLongitude(body: Astronomy.Body, date: Date): number {
  if (body === Astronomy.Body.Sun) return Astronomy.SunPosition(date).elon;
  if (body === Astronomy.Body.Moon) return Astronomy.EclipticGeoMoon(date).lon;
  return Astronomy.Ecliptic(Astronomy.GeoVector(body, date, true)).elon;
}

export function signOf(longitude: number): ZodiacSign {
  const idx = Math.floor((((longitude % 360) + 360) % 360) / 30);
  return ZODIAC_SIGNS[idx]!;
}

export function solarHouse(bodySign: ZodiacSign, readingSign: ZodiacSign): number {
  return ((ZODIAC_SIGNS.indexOf(bodySign) - ZODIAC_SIGNS.indexOf(readingSign) + 12) % 12) + 1;
}

/** Signed shortest difference a-b in (-180, 180]. */
function diff180(a: number, b: number): number {
  let d = (((a - b) % 360) + 360) % 360;
  if (d > 180) d -= 360;
  return d;
}

/** Daily motion in degrees; negative means retrograde. */
export function dailyMotion(body: Astronomy.Body, date: Date): number {
  const before = eclipticLongitude(body, new Date(date.getTime() - DAY_MS / 2));
  const after = eclipticLongitude(body, new Date(date.getTime() + DAY_MS / 2));
  return diff180(after, before);
}

/** Bisect a sign change of f between t0 and t1 down to ~1 minute. */
function bisect(f: (d: Date) => number, t0: number, t1: number): Date {
  let lo = t0;
  let hi = t1;
  const flo = Math.sign(f(new Date(lo)));
  while (hi - lo > 60_000) {
    const mid = (lo + hi) / 2;
    if (Math.sign(f(new Date(mid))) === flo) lo = mid;
    else hi = mid;
  }
  return new Date((lo + hi) / 2);
}

const NY_FORMAT = new Intl.DateTimeFormat('en-US', {
  timeZone: 'America/New_York',
  month: 'short',
  day: 'numeric',
  year: 'numeric',
  hour: 'numeric',
  minute: '2-digit',
  timeZoneName: 'short'
});

function local(d: Date): string {
  return NY_FORMAT.format(d);
}

function slug(s: string): string {
  return s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
}

function dayStamp(d: Date): string {
  return d.toISOString().slice(0, 10);
}

export function parseRange(start: string, end: string): { t0: number; t1: number } {
  const t0 = Date.parse(`${start}T00:00:00Z`);
  const t1 = Date.parse(`${end}T23:59:59Z`);
  if (!Number.isFinite(t0) || !Number.isFinite(t1) || t1 < t0) throw new Error(`Invalid date range ${start}..${end}`);
  return { t0, t1 };
}

function positions(at: Date, readingSign: ZodiacSign): PlanetPosition[] {
  return BODIES.map((body) => {
    const lon = eclipticLongitude(body, at);
    const sign = signOf(lon);
    return {
      body,
      sign,
      degree: Math.round((lon % 30) * 10) / 10,
      retrograde: body === Astronomy.Body.Sun || body === Astronomy.Body.Moon ? false : dailyMotion(body, at) < 0,
      solarHouse: solarHouse(sign, readingSign)
    };
  });
}

function ingresses(t0: number, t1: number, readingSign: ZodiacSign): TransitEvent[] {
  const out: TransitEvent[] = [];
  for (const body of SLOW_BODIES) {
    let prevT = t0;
    let prevIdx = Math.floor(eclipticLongitude(body, new Date(t0)) / 30);
    for (let t = t0 + DAY_MS / 4; t <= t1 + 1; t += DAY_MS / 4) {
      const idx = Math.floor(eclipticLongitude(body, new Date(t)) / 30);
      if (idx !== prevIdx) {
        const boundary = (prevIdx + 1) % 12 === idx ? idx * 30 : prevIdx * 30; // forward vs retrograde ingress
        const at = bisect((d) => diff180(eclipticLongitude(body, d), boundary), prevT, t);
        const sign = ZODIAC_SIGNS[idx]!;
        const retro = (prevIdx + 1) % 12 !== idx;
        out.push({
          id: `ingress-${slug(body)}-${slug(sign)}-${dayStamp(at)}`,
          kind: 'ingress',
          at: at.toISOString(),
          atLocal: local(at),
          description: `${body} ${retro ? 'retrogrades back into' : 'enters'} ${sign}`,
          solarHouse: solarHouse(sign, readingSign)
        });
      }
      prevIdx = idx;
      prevT = t;
    }
  }
  return out;
}

function stations(t0: number, t1: number, readingSign: ZodiacSign): TransitEvent[] {
  const out: TransitEvent[] = [];
  for (const body of RETRO_CAPABLE) {
    let prevT = t0;
    let prevSpeed = dailyMotion(body, new Date(t0));
    for (let t = t0 + DAY_MS / 2; t <= t1 + 1; t += DAY_MS / 2) {
      const speed = dailyMotion(body, new Date(t));
      if (Math.sign(speed) !== Math.sign(prevSpeed) && speed !== 0) {
        const at = bisect((d) => dailyMotion(body, d), prevT, t);
        const lon = eclipticLongitude(body, at);
        const sign = signOf(lon);
        const goingRetro = speed < 0;
        out.push({
          id: `station-${goingRetro ? 'rx' : 'direct'}-${slug(body)}-${dayStamp(at)}`,
          kind: goingRetro ? 'station-retrograde' : 'station-direct',
          at: at.toISOString(),
          atLocal: local(at),
          description: `${body} stations ${goingRetro ? 'retrograde' : 'direct'} at ${Math.floor(lon % 30)}° ${sign}`,
          solarHouse: solarHouse(sign, readingSign)
        });
      }
      prevSpeed = speed;
      prevT = t;
    }
  }
  return out;
}

const QUARTER_NAMES = ['New Moon', 'First Quarter Moon', 'Full Moon', 'Last Quarter Moon'];

function lunations(t0: number, t1: number, readingSign: ZodiacSign): TransitEvent[] {
  const out: TransitEvent[] = [];
  let mq = Astronomy.SearchMoonQuarter(new Date(t0));
  while (mq.time.date.getTime() <= t1) {
    const at = mq.time.date;
    const sign = signOf(eclipticLongitude(Astronomy.Body.Moon, at));
    const name = QUARTER_NAMES[mq.quarter]!;
    out.push({
      id: `lunation-${slug(name)}-${dayStamp(at)}`,
      kind: 'lunation',
      at: at.toISOString(),
      atLocal: local(at),
      description: `${name} in ${sign}`,
      solarHouse: solarHouse(sign, readingSign)
    });
    mq = Astronomy.NextMoonQuarter(mq);
  }
  return out;
}

function eclipses(t0: number, t1: number, readingSign: ZodiacSign): TransitEvent[] {
  const out: TransitEvent[] = [];
  let lunar = Astronomy.SearchLunarEclipse(new Date(t0));
  while (lunar.peak.date.getTime() <= t1) {
    const at = lunar.peak.date;
    const sign = signOf(eclipticLongitude(Astronomy.Body.Moon, at));
    out.push({
      id: `eclipse-lunar-${dayStamp(at)}`,
      kind: 'eclipse',
      at: at.toISOString(),
      atLocal: local(at),
      description: `${lunar.kind[0]!.toUpperCase()}${lunar.kind.slice(1)} lunar eclipse in ${sign}`,
      solarHouse: solarHouse(sign, readingSign)
    });
    lunar = Astronomy.NextLunarEclipse(lunar.peak);
  }
  let solar = Astronomy.SearchGlobalSolarEclipse(new Date(t0));
  while (solar.peak.date.getTime() <= t1) {
    const at = solar.peak.date;
    const sign = signOf(eclipticLongitude(Astronomy.Body.Sun, at));
    out.push({
      id: `eclipse-solar-${dayStamp(at)}`,
      kind: 'eclipse',
      at: at.toISOString(),
      atLocal: local(at),
      description: `${solar.kind[0]!.toUpperCase()}${solar.kind.slice(1)} solar eclipse in ${sign}`,
      solarHouse: solarHouse(sign, readingSign)
    });
    solar = Astronomy.NextGlobalSolarEclipse(solar.peak);
  }
  return out;
}

function aspects(t0: number, t1: number): TransitEvent[] {
  const out: TransitEvent[] = [];
  const step = DAY_MS / 2;
  for (const [a, b] of aspectPairs()) {
    for (const { name, angle } of ASPECTS) {
      // f(t) crosses zero when the separation hits the aspect angle.
      const f = (d: Date): number => {
        const sep = diff180(eclipticLongitude(a, d), eclipticLongitude(b, d));
        if (angle === 0) return sep;
        if (angle === 180) return diff180(sep, 180);
        return Math.abs(sep) - angle;
      };
      let prevT = t0;
      let prev = f(new Date(t0));
      for (let t = t0 + step; t <= t1 + 1; t += step) {
        const cur = f(new Date(t));
        // Ignore the jump when sep wraps through +/-180 (not a real crossing).
        if (Math.sign(cur) !== Math.sign(prev) && Math.abs(cur - prev) < 30) {
          const at = bisect(f, prevT, t);
          const signA = signOf(eclipticLongitude(a, at));
          const signB = signOf(eclipticLongitude(b, at));
          out.push({
            id: `aspect-${slug(a)}-${name}-${slug(b)}-${dayStamp(at)}`,
            kind: 'aspect',
            at: at.toISOString(),
            atLocal: local(at),
            description: `${a} in ${signA} ${name} ${b} in ${signB} (exact)`,
            solarHouse: null
          });
        }
        prev = cur;
        prevT = t;
      }
    }
  }
  return out;
}

export function computeTransitReport(sign: ZodiacSign, start: string, end: string): TransitReport {
  const { t0, t1 } = parseRange(start, end);
  const events = [
    ...ingresses(t0, t1, sign),
    ...stations(t0, t1, sign),
    ...lunations(t0, t1, sign),
    ...eclipses(t0, t1, sign),
    ...aspects(t0, t1)
  ].sort((x, y) => x.at.localeCompare(y.at));

  return {
    sign,
    start,
    end,
    source: 'Computed with astronomy-engine (geocentric, tropical zodiac, whole-sign solar houses from the reading sign). Times in America/New_York.',
    positionsAtStart: positions(new Date(t0), sign),
    events
  };
}

/** Compact text block for prompts. Every line carries its event id so the model can cite it. */
export function formatTransitBrief(report: TransitReport): string {
  const pos = report.positionsAtStart
    .map((p) => `- ${p.body}: ${p.degree.toFixed(1)}° ${p.sign}${p.retrograde ? ' (retrograde)' : ''}, ${ordinal(p.solarHouse)} house from ${report.sign}`)
    .join('\n');
  const ev = report.events.length
    ? report.events
        .map((e) => `- [${e.id}] ${e.atLocal}: ${e.description}${e.solarHouse ? ` (${ordinal(e.solarHouse)} house for ${report.sign})` : ''}`)
        .join('\n')
    : '- No sign changes, stations, lunations or exact aspects in this window.';
  return `Sky at ${report.start} 00:00 UTC:\n${pos}\n\nEvents ${report.start} to ${report.end}:\n${ev}`;
}

export function ordinal(n: number): string {
  const s = ['th', 'st', 'nd', 'rd'];
  const v = n % 100;
  return `${n}${s[(v - 20) % 10] ?? s[v] ?? s[0]}`;
}
