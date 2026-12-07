// PostToolUse: after Claude edits a TS/TSX file, run typecheck, lint on the file, and related tests.
// Exit code 2 sends the failure output back to Claude so it fixes it before moving on.
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { relative } from 'node:path';

let input = {};
try {
  input = JSON.parse(readFileSync(0, 'utf8') || '{}');
} catch {
  process.exit(0);
}
const file = input?.tool_input?.file_path;
if (!file || !/\.(ts|tsx|mjs)$/.test(file) || /node_modules|dist\//.test(file)) process.exit(0);

const root = process.env.CLAUDE_PROJECT_DIR ?? process.cwd();
const rel = relative(root, file);
const npx = process.platform === 'win32' ? 'npx.cmd' : 'npx';
const steps = [
  ['typecheck', [npx, ['tsc', '-p', 'tsconfig.json', '--noEmit']]],
  ['lint', [npx, ['eslint', '--max-warnings=0', rel]]],
  ['tests', [npx, ['vitest', 'related', '--run', '--passWithNoTests', rel]]]
];

for (const [name, [cmd, args]] of steps) {
  try {
    execFileSync(cmd, args, { cwd: root, stdio: 'pipe', encoding: 'utf8', timeout: 150_000 });
  } catch (err) {
    const out = `${err.stdout ?? ''}${err.stderr ?? ''}`.trim().split('\n').slice(-40).join('\n');
    process.stderr.write(`post-edit ${name} failed for ${rel}:\n${out}\n`);
    process.exit(2);
  }
}
process.exit(0);
