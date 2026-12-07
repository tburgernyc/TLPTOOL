import { IntroModelOutputSchema, type ReadingRequest } from '../src/lib/schemas.js';
import {
  DEFAULT_MODEL,
  FALLBACK_BETA,
  INTRO_JSON_SCHEMA,
  READING_MAX_TOKENS,
  buildIntroParams,
  buildReadingParams,
  buildReadingPrompt,
  resolveModelConfig
} from '../server/claude/payloads.js';
import { TJ_SYSTEM_PROMPT } from '../server/claude/prompts.js';
import { effectiveGaze, relationalNotes, spreadStats } from '../server/claude/spreadAnalysis.js';

const setup = { sign: 'Scorpio' as const, start: '2026-12-01', end: '2026-12-31', topic: 'Love', readingFor: 'Collective' };
const ids = ['major-19', 'major-9', 'swords-13', 'cups-2', 'wands-13', 'pentacles-10', 'major-18', 'cups-1', 'swords-6', 'major-16', 'pentacles-9', 'wands-3', 'major-0'];
const req: ReadingRequest = {
  setup,
  introScript: 'Welcome back to Tarot Light Path. Let me shuffle.',
  astrologyBrief: 'Theme: Venus comes home.',
  pulls: ids.map((cardId, i) => ({ slotIndex: i + 1, cardId, orientation: i === 1 ? 'reversed' : 'upright' }))
};

describe('resolveModelConfig', () => {
  it('defaults to the current Opus model at high effort and honors TLP_MODEL / TLP_EFFORT', () => {
    expect(resolveModelConfig({})).toEqual({ model: DEFAULT_MODEL, effort: 'high' });
    expect(resolveModelConfig({ TLP_MODEL: 'claude-sonnet-5-5', TLP_EFFORT: 'medium' })).toEqual({ model: 'claude-sonnet-5-5', effort: 'medium' });
    expect(resolveModelConfig({ TLP_EFFORT: 'turbo' }).effort).toBe('high');
  });
});

describe('buildReadingParams', () => {
  const params = buildReadingParams({ model: 'claude-opus-5-5', effort: 'high' }, req);

  it('streams with room for a 10+ minute script and adaptive thinking', () => {
    expect(params.stream).toBe(true);
    expect(params.max_tokens).toBe(READING_MAX_TOKENS);
    expect(params.max_tokens).toBeGreaterThanOrEqual(16_000);
    expect(params.thinking).toEqual({ type: 'adaptive' });
    expect(params.output_config).toEqual({ effort: 'high' });
    expect(params.system).toBe(TJ_SYSTEM_PROMPT);
  });

  it('opts into server-side refusal fallbacks only for models that support them', () => {
    expect(params.betas).toEqual([FALLBACK_BETA]);
    expect(params.fallbacks).toBe('default');
    const haiku = buildReadingParams({ model: 'claude-haiku-5-5', effort: 'low' }, req);
    expect(haiku.betas).toBeUndefined();
    expect(haiku.fallbacks).toBeUndefined();
  });

  it('never carries an API key or the word dangerouslyAllowBrowser', () => {
    expect(JSON.stringify(params)).not.toMatch(/sk-ant|apiKey|dangerouslyAllowBrowser/);
  });
});

describe('buildReadingPrompt', () => {
  const prompt = buildReadingPrompt(req);
  it('includes all 13 cards in order with roles, orientations and imagery', () => {
    for (let i = 1; i <= 13; i++) expect(prompt).toContain(`Card ${i} [`);
    expect(prompt.indexOf('Card 1 [')).toBeLessThan(prompt.indexOf('Card 13 ['));
    expect(prompt).toContain('The Hermit, REVERSED');
    expect(prompt).toContain('Card 13 [Card 13 · Bottom of the deck (subconscious)]: The Fool');
    expect(prompt).toMatch(/sunflowers/i);
    expect(prompt).toContain('black cat');
    expect(prompt).toContain('at least 1,700 words');
  });
  it('tells the model not to state a side for low-confidence gazes', () => {
    expect(prompt).toContain('Do not name left or right for this card.');
  });
});

describe('spread analysis', () => {
  it('flips left/right and up/down for reversed cards', () => {
    expect(effectiveGaze('toward-viewer-left', 'reversed')).toBe('toward-viewer-right');
    expect(effectiveGaze('downward', 'reversed')).toBe('upward');
    expect(effectiveGaze('toward-viewer', 'reversed')).toBe('toward-viewer');
  });

  it('notes figures facing each other across adjacent cards', () => {
    // Queen of Swords faces right, the Hermit (to her right) faces left: they face each other.
    const notes = relationalNotes([
      { slotIndex: 1, cardId: 'swords-13', orientation: 'upright' },
      { slotIndex: 2, cardId: 'major-9', orientation: 'upright' }
    ]);
    expect(notes.join('\n')).toContain('face each other');
    const away = relationalNotes([
      { slotIndex: 1, cardId: 'major-9', orientation: 'upright' },
      { slotIndex: 2, cardId: 'swords-13', orientation: 'upright' }
    ]);
    expect(away.join('\n')).toContain('turn their backs');
  });

  it('summarizes suits, majors, reversals, sunflowers and animals', () => {
    const stats = spreadStats(req.pulls).join('\n');
    expect(stats).toContain('Major Arcana: 5 of 13. Reversed: 1 of 13.');
    expect(stats).toContain('Sunflowers appear in: The Sun, Queen of Wands.');
    expect(stats).toMatch(/Animals appear in: .*wolf/);
  });
});

describe('buildIntroParams', () => {
  it('requests structured JSON with a strict schema that matches the zod schema', () => {
    const p = buildIntroParams({ model: 'claude-opus-5-5', effort: 'high' }, setup, '- [ingress-x] Dec 4: Venus enters Scorpio');
    expect(p.output_config?.format).toEqual({ type: 'json_schema', schema: INTRO_JSON_SCHEMA });
    expect(INTRO_JSON_SCHEMA.additionalProperties).toBe(false);
    const sample = { astrology_summary: { theme: 't', highlights: [{ event_id: 'a', plain_english: 'b' }] }, intro_script: 's' };
    expect(IntroModelOutputSchema.parse(sample)).toEqual(sample);
    const content = p.messages[0]!.content as string;
    expect(content).toContain('[ingress-x]');
    expect(content).toContain('the Scorpio collective');
  });

  it('forbids specific transits when the ephemeris is unavailable', () => {
    const p = buildIntroParams({ model: 'claude-opus-5-5', effort: 'high' }, { ...setup, readingFor: 'Dana' }, null);
    const content = p.messages[0]!.content as string;
    expect(content).toContain('UNAVAILABLE');
    expect(content).toContain('Reading for: Dana');
  });
});
