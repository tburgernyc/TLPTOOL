import { readFileSync, readdirSync, statSync, existsSync } from 'node:fs';
import { join } from 'node:path';

function walk(dir: string): string[] {
  return readdirSync(dir).flatMap((n) => {
    const p = join(dir, n);
    return statSync(p).isDirectory() ? walk(p) : [p];
  });
}

describe('API key stays server-side', () => {
  it('no browser source file imports the Anthropic SDK or reads env secrets', () => {
    for (const file of walk('src').filter((f) => /\.(ts|tsx)$/.test(f))) {
      const text = readFileSync(file, 'utf8');
      expect(text, file).not.toMatch(/@anthropic-ai\/sdk/);
      expect(text, file).not.toMatch(/ANTHROPIC_API_KEY/);
      expect(text, file).not.toMatch(/process\.env/);
      expect(text, file).not.toMatch(/dangerouslyAllowBrowser/);
    }
  });

  it('the built bundle (if present) is clean', async () => {
    if (!existsSync('dist')) return; // `npm run build` runs scripts/check-bundle.mjs itself
    // @ts-expect-error plain .mjs helper without types
    const { findLeaks } = (await import('../scripts/check-bundle.mjs')) as { findLeaks: (d: string) => string[] };
    expect(findLeaks('dist')).toEqual([]);
  });
});
