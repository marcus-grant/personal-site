/*
 * Tests for the port parameter of the serve recipe, through a dry run
 * that starts no server.
 * Author: Marcus Grant
 * Created: 2026-12-24
 * License: AGPL-3.0-or-later
 */

import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';

import { JUSTFILE, run } from '../helper/repo.js';

/**
 * Reads the command the serve recipe would run.
 * @param {...string} args Arguments for the recipe.
 * @returns {string} The command, which just prints to standard error.
 */
function serveCommand(...args) {
  const result = run(
    path.dirname(JUSTFILE),
    ['just', '--dry-run', 'serve', ...args],
  );
  assert.equal(result.status, 0, result.stderr);
  return result.stderr.trim();
}

describe('just serve', () => {
  it('serves on port 8080 by default', () => {
    assert.equal(serveCommand(), 'npx @11ty/eleventy --serve --port=8080');
  });

  it('serves on the port it is given', () => {
    assert.equal(serveCommand('9000'), 'npx @11ty/eleventy --serve --port=9000');
  });
});
