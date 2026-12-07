// PreToolUse guard: blocks destructive shell commands. Exit code 2 blocks the call and shows stderr to Claude.
import { readFileSync } from 'node:fs';

export function blockedReason(command) {
  const cmd = ` ${command.replace(/\s+/g, ' ')} `;
  const rm = /(^|[;&|(\s])rm\s+((-[a-zA-Z]*\s+)*)/g;
  for (const m of cmd.matchAll(rm)) {
    const flags = (m[2] ?? '').replace(/\s+/g, '');
    if (/r/i.test(flags) && /f/.test(flags)) return 'rm -rf is blocked in this repo. Delete specific files, or ask the user to run it.';
  }
  if (/\brm\s+.*--recursive\b.*--force\b|\brm\s+.*--force\b.*--recursive\b/.test(cmd)) return 'rm --recursive --force is blocked.';
  if (/\bgit\s+push\b[^;&|]*(\s--force(-with-lease)?\b|\s-f\b|\s\+\S)/.test(cmd)) return 'Force pushes are blocked. Ask the user to approve and run it themselves.';
  if (/\bgit\s+reset\s+--hard\b/.test(cmd)) return 'git reset --hard is blocked; it discards work. Ask the user first.';
  return null;
}

if (import.meta.url === `file://${process.argv[1]}`) {
  let input = {};
  try {
    input = JSON.parse(readFileSync(0, 'utf8') || '{}');
  } catch {
    process.exit(0);
  }
  const command = input?.tool_input?.command ?? '';
  const reason = blockedReason(String(command));
  if (reason) {
    process.stderr.write(`Blocked by .claude/hooks/guard-bash.mjs: ${reason}\n`);
    process.exit(2);
  }
  process.exit(0);
}
