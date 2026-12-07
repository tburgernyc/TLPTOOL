import { z } from 'zod';

export const ZODIAC_SIGNS = [
  'Aries', 'Taurus', 'Gemini', 'Cancer', 'Leo', 'Virgo',
  'Libra', 'Scorpio', 'Sagittarius', 'Capricorn', 'Aquarius', 'Pisces'
] as const;
export type ZodiacSign = (typeof ZODIAC_SIGNS)[number];

export const MAX_RANGE_DAYS = 120;

const isoDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Use YYYY-MM-DD');

export const ReadingSetupSchema = z
  .object({
    sign: z.enum(ZODIAC_SIGNS),
    start: isoDate,
    end: isoDate,
    topic: z.string().trim().min(2).max(120),
    readingFor: z.string().trim().min(1).max(80)
  })
  .refine((v) => v.start <= v.end, { message: 'Timeframe end must be on or after the start', path: ['end'] })
  .refine((v) => (Date.parse(v.end) - Date.parse(v.start)) / 86_400_000 <= MAX_RANGE_DAYS, {
    message: `Timeframe can be at most ${MAX_RANGE_DAYS} days`,
    path: ['end']
  });
export type ReadingSetup = z.infer<typeof ReadingSetupSchema>;

export const PullInputSchema = z.object({
  slotIndex: z.number().int().min(1).max(13),
  cardId: z.string().min(1).max(40),
  orientation: z.enum(['upright', 'reversed'])
});

export const ReadingRequestSchema = z.object({
  setup: ReadingSetupSchema,
  introScript: z.string().max(20_000),
  astrologyBrief: z.string().max(6_000),
  pulls: z.array(PullInputSchema).length(13)
});
export type ReadingRequest = z.infer<typeof ReadingRequestSchema>;

/** What the model returns for the intro (structured output). */
export const IntroModelOutputSchema = z.object({
  astrology_summary: z.object({
    theme: z.string(),
    highlights: z.array(z.object({ event_id: z.string(), plain_english: z.string() }))
  }),
  intro_script: z.string()
});
export type IntroModelOutput = z.infer<typeof IntroModelOutputSchema>;

export interface TransitEvent {
  id: string;
  kind: 'ingress' | 'station-retrograde' | 'station-direct' | 'lunation' | 'aspect' | 'eclipse';
  /** ISO timestamp (UTC). */
  at: string;
  /** Date and time in New York, e.g. "Dec 9, 2026, 7:52 PM EST". */
  atLocal: string;
  description: string;
  /** Whole-sign solar house for the reading's sign, when the event happens in a sign. */
  solarHouse: number | null;
}

export interface PlanetPosition {
  body: string;
  sign: ZodiacSign;
  degree: number;
  retrograde: boolean;
  solarHouse: number;
}

export interface TransitReport {
  sign: ZodiacSign;
  start: string;
  end: string;
  source: string;
  positionsAtStart: PlanetPosition[];
  events: TransitEvent[];
}

export interface IntroResponse {
  introScript: string;
  astrology: {
    theme: string;
    highlights: Array<{ eventId: string; plainEnglish: string; verified: boolean }>;
  };
  transits: TransitReport | null;
  /** Non-empty when something could not be verified; the UI shows these verbatim. */
  warnings: string[];
  model: string;
}

/** One line of the reading stream (NDJSON). */
export type ReadingStreamEvent =
  | { type: 'text'; text: string }
  | { type: 'done'; stopReason: string | null; model: string }
  | { type: 'error'; message: string };
