// Fails the build if anything server-only leaked into the browser bundle.
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';

const FORBIDDEN = [/ANTHROPIC_API_KEY/, /@anthropic-ai\/sdk/, /dangerouslyAllowBrowser/, /x-api-key/i, /sk-ant-[a-z0-9]/i];

function files(dir) {
  return readdirSync(dir).flatMap((name) => {
    const p = join(dir, name);
    return statSync(p).isDirectory() ? files(p) : [p];
  });
}

export function findLeaks(dir, secret = process.env.ANTHROPIC_API_KEY) {
  const leaks = [];
  for (const file of files(dir).filter((f) => /\.(js|mjs|css|html|map)$/.test(f))) {
    const text = readFileSync(file, 'utf8');
    for (const re of FORBIDDEN) if (re.test(text)) leaks.push(`${file}: matches ${re}`);
    if (secret && secret.length > 8 && text.includes(secret)) leaks.push(`${file}: contains the actual API key value`);
  }
  return leaks;
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const dir = process.argv[2] ?? 'dist';
  const leaks = findLeaks(dir);
  if (leaks.length) {
    console.error(`Server-only code leaked into ${dir}:\n${leaks.join('\n')}`);
    process.exit(1);
  }
  console.info(`check-bundle: ${dir} is clean (no API key, no Anthropic SDK).`);
}
