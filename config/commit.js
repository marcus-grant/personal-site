/*
 * Read the commit checked out in the renderer's folder, for the footer's
 * source link.
 * Author: Marcus Grant
 * Created: 2026-12-25
 * License: AGPL-3.0-or-later
 */

import { spawnSync } from 'node:child_process';

/**
 * Returns the full hash of the commit checked out in a folder that is the
 * top folder of its repository.
 * Elsewhere in a repository git would answer with a commit that is not
 * the folder's own, so no hash is returned there.
 * Nothing is thrown when the commit is not known.
 * @param {string} dir Folder to look in.
 * @param {(reason: string) => void} onUnknown Told why the commit is not
 * known.
 * @param {object} [options] Runner options.
 * @param {string} [options.command] The git executable; for tests.
 * @returns {string | undefined} The hash, or undefined.
 */
export function readCommit(dir, onUnknown, { command = 'git' } = {}) {
  const result = spawnSync(
    command,
    ['rev-parse', '--show-prefix', 'HEAD'],
    { cwd: dir, encoding: 'utf8' },
  );
  if (result.error || result.status !== 0) {
    onUnknown(result.error?.message ?? result.stderr.split('\n')[0]);
    return undefined;
  }

  // The prefix is the folder's path below the top folder, empty at it.
  const [prefix, hash] = result.stdout.split('\n');
  if (prefix !== '') {
    onUnknown(`${dir} is not the top folder of its repository`);
    return undefined;
  }

  return hash;
}
