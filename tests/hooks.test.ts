// @ts-expect-error plain .mjs hook without types
import { blockedReason } from '../.claude/hooks/guard-bash.mjs';

const check = blockedReason as (c: string) => string | null;

describe('PreToolUse bash guard', () => {
  it.each(['rm -rf dist', 'rm -fr node_modules', 'cd x && rm -r -f build', 'sudo rm -Rf /', 'git push --force origin main', 'git push -f', 'git push origin +main', 'git push --force-with-lease', 'git reset --hard HEAD~1'])(
    'blocks %s',
    (cmd) => expect(check(cmd)).toBeTruthy()
  );
  it.each(['rm dist/index.html', 'rm -r tmpdir', 'git push origin feat/x', 'npm run check', 'git reset --soft HEAD~1', 'echo "-rf"'])('allows %s', (cmd) =>
    expect(check(cmd)).toBeNull()
  );
});
