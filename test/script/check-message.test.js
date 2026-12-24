/*
 * Tests for the commit message check, run against real commits in
 * temporary repositories with no hooks active.
 * Author: Marcus Grant
 * Created: 2026-12-24
 * License: AGPL-3.0-or-later
 */

import { describe, it, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { git, makeRepo, removeRepo, run } from '../helper/repo.js';

const script = fileURLToPath(
  new URL('../../script/check-message', import.meta.url),
);

/** @type {import('../helper/repo.js').Repo} */
let repo;

/**
 * Adds an empty commit to the current branch.
 * @param {string} message The commit message.
 * @returns {string} The abbreviated hash the check reports.
 */
function commit(message) {
  git(repo, 'commit', '--quiet', '--allow-empty', '-m', message);
  return git(repo, 'rev-parse', '--short', 'HEAD');
}

/**
 * Runs the message check.
 * @param {string} base Base to compare HEAD with.
 * @param {string} [dir] Working tree to run in.
 * @returns {{ status: number | null, output: string }} The exit status
 * and everything the check printed.
 */
function check(base, dir = repo.dir) {
  const { status, stdout, stderr } = run(dir, [script, base]);
  return { status, output: stdout + stderr };
}

describe('check-message', () => {
  beforeEach(() => {
    repo = makeRepo();
    git(repo, 'switch', '--quiet', '-c', 'chr/topic');
  });

  afterEach(() => {
    removeRepo(repo);
  });

  it('passes good messages and says how many it checked', () => {
    commit('Ft: Add one thing');
    commit('Fix: Mend another\n\n- With a body');
    const { status, output } = check('main');

    assert.equal(status, 0, output);
    assert.match(output, /\b2 commit messages\b/);
  });

  it('fails a bad message and names its commit', () => {
    const hash = commit('no prefix here');
    const { status, output } = check('main');

    assert.equal(status, 1, output);
    assert.ok(output.includes(`${hash} no prefix here`), output);
  });

  it('reports every bad message', () => {
    const first = commit('first bad one');
    const second = commit('second bad one');
    const { status, output } = check('main');

    assert.equal(status, 1, output);
    assert.ok(output.includes(`${first} first bad one`), output);
    assert.ok(output.includes(`${second} second bad one`), output);
  });

  it('fails a bad message followed by a good commit', () => {
    const bad = commit('bad then good');
    const good = commit('Ft: Follow with a good one');
    const { status, output } = check('main');

    assert.equal(status, 1, output);
    assert.ok(output.includes(`${bad} bad then good`), output);
    assert.ok(!output.includes(good), output);
  });

  it('skips a merge commit but checks what it brings in', () => {
    git(repo, 'switch', '--quiet', '-c', 'chr/side');
    const side = commit('bad on the side');
    git(repo, 'switch', '--quiet', 'chr/topic');
    commit('Ft: Move the topic on');
    git(repo, 'merge', '--quiet', '--no-ff', '-m', 'Merge side', 'chr/side');
    const { status, output } = check('main');

    assert.equal(status, 1, output);
    assert.ok(output.includes(`${side} bad on the side`), output);
    assert.ok(!output.includes('Merge side'), output);
  });

  it('does not report a bad message already on the base', () => {
    git(repo, 'switch', '--quiet', 'main');
    commit('bad on main');
    git(repo, 'switch', '--quiet', '-c', 'chr/later');
    commit('Ft: Start from main');
    const { status, output } = check('main');

    assert.equal(status, 0, output);
    assert.match(output, /\b1 commit message\b/);
  });

  it('fails when the base does not exist, naming it', () => {
    commit('Ft: Add one thing');
    const { status, output } = check('origin/absent');

    assert.notEqual(status, 0);
    assert.match(output, /base not found: origin\/absent/);
  });

  it('fails on a partial history and says why', () => {
    commit('hidden by the shallow clone');
    commit('Ft: Add the visible commit');
    const clone = path.join(repo.root, 'clone');
    git(
      repo, 'clone', '--quiet', '--depth=1', '--no-single-branch',
      `file://${repo.dir}`, clone,
    );
    const { status, output } = check('origin/main', clone);

    assert.notEqual(status, 0);
    assert.match(output, /history is partial/);
  });

  it('passes a branch with no new commits, saying so', () => {
    const { status, output } = check('main');

    assert.equal(status, 0, output);
    assert.match(output, /nothing to check/);
  });

  it('passes a branch whose only new commit is a merge, saying so', () => {
    git(repo, 'switch', '--quiet', 'main');
    commit('Ft: Move main on');
    git(repo, 'switch', '--quiet', 'chr/topic');
    git(repo, 'merge', '--quiet', '--no-ff', '-m', 'Merge main', 'main');
    const { status, output } = check('main');

    assert.equal(status, 0, output);
    assert.match(output, /nothing to check/);
  });
});
