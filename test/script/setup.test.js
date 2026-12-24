/*
 * Tests for the setup recipe, run from a copy of the project justfile
 * in a temporary repository.
 * Author: Marcus Grant
 * Created: 2026-12-23
 * License: AGPL-3.0-or-later
 */

import { describe, it, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

import { JUSTFILE, git, makeRepo, removeRepo, run } from '../helper/repo.js';

/** @type {import('../helper/repo.js').Repo} */
let repo;

/**
 * Lists the repository's own config entries, sorted, since git groups
 * them by section.
 * @returns {string[]} One key=value line per entry.
 */
function localConfig() {
  return git(repo, 'config', '--local', '--list').split('\n').sort();
}

/** Runs the setup recipe and requires it to succeed. */
function setup() {
  const result = run(repo.dir, ['just', 'setup']);
  assert.equal(result.status, 0, result.stderr);
}

describe('just setup', () => {
  beforeEach(() => {
    repo = makeRepo();
    fs.copyFileSync(JUSTFILE, path.join(repo.dir, 'justfile'));
  });

  afterEach(() => {
    removeRepo(repo);
  });

  it('sets core.hooksPath and no other config', () => {
    const before = localConfig();
    setup();

    assert.deepEqual(
      localConfig(),
      [...before, 'core.hookspath=script/hook'].sort(),
    );
  });

  it('changes nothing when run a second time', () => {
    setup();
    const first = localConfig();
    setup();

    assert.deepEqual(localConfig(), first);
  });
});
