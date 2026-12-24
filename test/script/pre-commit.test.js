/*
 * Tests for the tracked pre-commit hook, run by real git in temporary
 * repositories with a stub check recipe.
 * Author: Marcus Grant
 * Created: 2026-12-23
 * License: AGPL-3.0-or-later
 */

import { describe, it, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

import { HOOK_DIR, git, makeRepo, removeRepo, run } from '../helper/repo.js';

/** @type {import('../helper/repo.js').Repo} */
let repo;

/**
 * Writes the stub check recipe, which logs outside the working tree
 * whether each git variable is set, never its value.
 * @param {number} status Exit status of the check.
 */
function stubCheck(status) {
  fs.writeFileSync(path.join(repo.dir, 'justfile'), `check:
    @echo "index:\${GIT_INDEX_FILE+set} dir:\${GIT_DIR+set}" > ../check.log
    @exit ${status}
`);
}

/**
 * Reads what the stub check logged.
 * @returns {string | null} The logged line, or null if it never ran.
 */
function checkLog() {
  const file = path.join(repo.root, 'check.log');
  return fs.existsSync(file) ? fs.readFileSync(file, 'utf8').trim() : null;
}

/**
 * Attempts an empty commit with the hooks active.
 * @param {string[]} [assignments] NAME=value pairs set for git.
 * @returns {{ status: number | null, stderr: string, moved: boolean }}
 * The exit status, error output, and whether HEAD moved.
 */
function commit(assignments) {
  const before = git(repo, 'rev-parse', 'HEAD');
  const { status, stderr } = run(
    repo.dir,
    ['git', 'commit', '--allow-empty', '-m', 'Tst: Try the hook'],
    assignments,
  );
  return { status, stderr, moved: git(repo, 'rev-parse', 'HEAD') !== before };
}

describe('pre-commit hook', () => {
  beforeEach(() => {
    repo = makeRepo();
    git(repo, 'config', 'core.hooksPath', HOOK_DIR);
  });

  afterEach(() => {
    removeRepo(repo);
  });

  it('refuses a commit on main, says why, and skips the check', () => {
    stubCheck(0);
    const result = commit();

    assert.notEqual(result.status, 0);
    assert.equal(result.moved, false);
    assert.match(result.stderr, /\bmain\b/);
    assert.equal(checkLog(), null);
  });

  it('allows a commit on another branch when the check passes', () => {
    stubCheck(0);
    git(repo, 'switch', '--quiet', '-c', 'chr/topic');
    const result = commit();

    assert.notEqual(checkLog(), null, 'the check did not run');
    assert.equal(result.status, 0, result.stderr);
    assert.equal(result.moved, true);
  });

  it('refuses a commit on another branch when the check fails', () => {
    stubCheck(1);
    git(repo, 'switch', '--quiet', '-c', 'chr/topic');
    const result = commit();

    assert.notEqual(checkLog(), null, 'the check did not run');
    assert.notEqual(result.status, 0);
    assert.equal(result.moved, false);
  });

  it('runs the check on a detached HEAD', () => {
    stubCheck(0);
    git(repo, 'switch', '--quiet', '--detach');
    const result = commit();

    assert.notEqual(checkLog(), null, 'the check did not run');
    assert.equal(result.status, 0, result.stderr);
    assert.equal(result.moved, true);
  });

  it('runs the check without GIT_INDEX_FILE or GIT_DIR set', () => {
    stubCheck(0);
    git(repo, 'switch', '--quiet', '-c', 'chr/topic');
    // Git exports GIT_DIR to hooks only in some setups, so force it.
    const result = commit([`GIT_DIR=${path.join(repo.dir, '.git')}`]);

    assert.equal(result.status, 0, result.stderr);
    assert.equal(checkLog(), 'index: dir:');
  });
});
