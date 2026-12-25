/*
 * Tests for reading the commit checked out in a folder, against
 * temporary repositories.
 * Author: Marcus Grant
 * Created: 2026-12-25
 * License: AGPL-3.0-or-later
 */

import { describe, it, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

import { readCommit } from '../../config/commit.js';
import { git, makeRepo, removeRepo, run } from '../helper/repo.js';

/** @type {import('../helper/repo.js').Repo} */
let repo;

/**
 * Reads the commit of a folder, collecting the reasons it is told.
 * @param {string} dir Folder to look in.
 * @param {{ command?: string }} [options] Passed to readCommit.
 * @returns {{ commit: string | undefined, reason: string[] }} What
 * readCommit returned, and each reason it gave.
 */
function read(dir, options) {
  /** @type {string[]} */
  const reason = [];
  const commit = readCommit(dir, (why) => reason.push(why), options);
  return { commit, reason };
}

/**
 * Reads git's own error for the command that asks for the commit.
 * @param {string} dir Folder where the command fails.
 * @returns {string} The first line of the error.
 */
function gitError(dir) {
  const args = ['git', 'rev-parse', '--show-prefix', 'HEAD'];
  return run(dir, args).stderr.split('\n')[0];
}

describe('readCommit', () => {
  beforeEach(() => {
    repo = makeRepo();
  });

  afterEach(() => {
    removeRepo(repo);
  });

  it('returns the full hash at the top folder of a repository', () => {
    const head = git(repo, 'rev-parse', 'HEAD');

    assert.match(head, /^[0-9a-f]{40}$/);
    assert.deepEqual(read(repo.dir), { commit: head, reason: [] });
  });

  it('returns nothing outside any repository, giving git\'s error', () => {
    assert.deepEqual(
      read(repo.root),
      { commit: undefined, reason: [gitError(repo.root)] },
    );
  });

  it('returns nothing for a repository without a commit', () => {
    const empty = { root: repo.root, dir: path.join(repo.root, 'empty') };
    fs.mkdirSync(empty.dir);
    git(empty, 'init', '--quiet', '--template=');

    assert.deepEqual(
      read(empty.dir),
      { commit: undefined, reason: [gitError(empty.dir)] },
    );
  });

  it('returns nothing for a subfolder of a repository', () => {
    const sub = path.join(repo.dir, 'sub');
    fs.mkdirSync(sub);

    assert.deepEqual(read(sub), {
      commit: undefined,
      reason: [`${sub} is not the top folder of its repository`],
    });
  });

  it('returns nothing when git is missing', () => {
    const command = 'personal-site-missing-command';
    const result = read(repo.dir, { command });

    assert.equal(result.commit, undefined);
    assert.equal(result.reason.length, 1);
    assert.match(result.reason[0], /personal-site-missing-command ENOENT/);
  });
});
