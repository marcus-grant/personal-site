/*
 * Computes the b3c32 code of a file with the b3c32sum command.
 * Author: Marcus Grant
 * Created: 2026-12-25
 * License: AGPL-3.0-or-later
 */

import { spawnSync } from 'node:child_process';
import path from 'node:path';

/** The b3c32 release the codes are computed with. */
const B3C32 = 'b3c32==0.0.4';

/**
 * Returns the b3c32 code of a file.
 * This is the only place the b3c32 command is run.
 * @param {string} file Path of the file.
 * @param {object} [options] Runner options.
 * @param {string} [options.command] The uv executable; for tests.
 * @returns {string} The 24-character code.
 * @throws {Error} Naming uv when it is not found, carrying b3c32sum's
 * message when it fails, or when its output is not a code.
 */
export function fileCode(file, { command = 'uv' } = {}) {
  const result = spawnSync(
    command,
    [
      'tool', 'run', '--from', B3C32,
      'b3c32sum', '--no-progress', path.resolve(file),
    ],
    { encoding: 'utf8' },
  );

  if (result.error) {
    if ('code' in result.error && result.error.code === 'ENOENT') {
      throw new Error(
        `uv is required to name stylesheets but was not found: ${command}`,
      );
    }
    throw result.error;
  }

  if (result.status !== 0) {
    throw new Error(
      `b3c32sum of ${file} failed (exit ${result.status}):\n${result.stderr}`,
    );
  }

  const code = /^([0-9A-Z]{24})\n$/.exec(result.stdout)?.[1];
  if (!code) {
    throw new Error(
      `b3c32sum of ${file} printed ${JSON.stringify(result.stdout)}, ` +
      'not a 24-character code',
    );
  }

  return code;
}
