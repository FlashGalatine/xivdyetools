/**
 * Emit only validated filter values to GITHUB_OUTPUT. Uncertain history means
 * all workspaces plus the sibling API contract, never an empty selection.
 */
import { execFileSync } from 'node:child_process';

const git = (...args: string[]) =>
  execFileSync('git', args, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'inherit'] }).trim();

function selectScope() {
  const all = { filter: '*', presets: true };
  try {
    // PR checkout is GitHub's synthetic merge, including on stacked PRs.
    // A push may include multiple commits before HEAD's first parent.
    const base =
      process.env.GITHUB_EVENT_NAME === 'pull_request'
        ? git('rev-parse', '--verify', 'HEAD^1')
        : process.env.PUSH_BEFORE;
    if (!base || !/^[0-9a-f]{40}$/.test(base) || /^0+$/.test(base)) {
      console.error('No usable comparison base. Checking all workspaces.');
      return all;
    }
    git('merge-base', '--is-ancestor', base, 'HEAD');
    const changed = git(
      'diff',
      '--name-only',
      '--no-renames',
      base,
      'HEAD',
      '--',
      'apps/presets-api',
    );
    return { filter: `...[${base}]`, presets: changed.length > 0 };
  } catch {
    console.error('Git could not verify the change range. Checking all workspaces.');
    return all;
  }
}

const { filter, presets } = selectScope();
console.log(`filter=${filter}\npresets=${presets}`);
