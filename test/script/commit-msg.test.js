/*
 * Tests for the tracked commit-msg hook, against the rules in
 * doc/CONTRIBUTE.md, "Commit message format".
 * Author: Marcus Grant
 * Created: 2026-12-24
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
 * Runs the hook on a message.
 * @param {...string} lines Lines of the message.
 * @returns {{ status: number | null, output: string }} The exit status
 * and everything the hook printed.
 */
function check(...lines) {
  const file = path.join(repo.root, 'message');
  fs.writeFileSync(file, `${lines.join('\n')}\n`);

  const { status, stdout, stderr } = run(
    repo.root,
    [path.join(HOOK_DIR, 'commit-msg'), file],
  );
  return { status, output: stdout + stderr };
}

/**
 * Requires the hook to accept a message.
 * @param {...string} lines Lines of the message.
 */
function accepts(...lines) {
  const { status, output } = check(...lines);
  assert.equal(status, 0, output);
}

/**
 * Requires the hook to refuse a message for a stated reason.
 * @param {RegExp} reason What the output must say.
 * @param {...string} lines Lines of the message.
 */
function refuses(reason, ...lines) {
  const { status, output } = check(...lines);
  assert.equal(status, 1, output);
  assert.match(output, reason);
}

describe('commit-msg hook', () => {
  beforeEach(() => {
    repo = makeRepo();
  });

  afterEach(() => {
    removeRepo(repo);
  });

  it('accepts a well-formed message with nested bullets', () => {
    accepts(
      'Ft: Add a thing',
      '',
      '- Say what changed',
      '  - Say why',
      '    - Say more',
    );
  });

  it('refuses an empty message', () => {
    refuses(/Empty commit message/, '');
  });

  it('accepts a title of 50 characters and refuses 51', () => {
    const title = `Ft: ${'A'.repeat(46)}`;
    assert.equal(title.length, 50);

    accepts(title);
    refuses(/title too long \(51 chars/, `${title}A`);
  });

  it('refuses a title without a prefix', () => {
    refuses(/Invalid commit message format/, 'Add a thing');
  });

  it('refuses lower case after the prefix', () => {
    refuses(/starts with capital letter or number/, 'Ft: add a thing');
  });

  it('refuses a body with no blank line after the title', () => {
    refuses(/Missing blank line/, 'Ft: Add a thing', '- Say what changed');
  });

  it('accepts a body line of 72 characters and refuses 73', () => {
    const line = `- ${'a'.repeat(70)}`;
    assert.equal(line.length, 72);

    accepts('Ft: Add a thing', '', line);
    refuses(
      /Body line 3 too long \(73 chars/,
      'Ft: Add a thing', '', `${line}a`,
    );
  });

  it('refuses a wrapped line that is not a bullet', () => {
    refuses(
      /Body line 4 invalid format/,
      'Ft: Add a thing', '', '- Say what changed', '  and wrap the line',
    );
  });

  it('refuses a bullet with an odd indent', () => {
    refuses(
      /Body line 4 invalid format/,
      'Ft: Add a thing', '', '- Say what changed', ' - Say why',
    );
  });

  it('refuses a co-author line', () => {
    refuses(
      /Signature blocks not allowed/,
      'Ft: Add a thing', '', 'Co-Authored-By: A Name <a@example.invalid>',
    );
  });

  it('refuses an emoji', () => {
    refuses(/Emoji not allowed/, 'Ft: Add a thing \u{1F600}');
  });

  it('ignores the lines git adds in an editor', () => {
    accepts(
      'Ft: Add a thing',
      '',
      '- Say what changed',
      '',
      '# Please enter the commit message for your changes.',
    );
    accepts(
      'Ft: Add a thing',
      '',
      '# ------------------------ >8 ------------------------',
      'diff --git a/file b/file',
    );
  });

  it('refuses a malformed message through git, leaving HEAD in place', () => {
    fs.writeFileSync(path.join(repo.dir, 'justfile'), 'check:\n    @true\n');
    git(repo, 'config', 'core.hooksPath', HOOK_DIR);
    git(repo, 'switch', '--quiet', '-c', 'chr/topic');
    const before = git(repo, 'rev-parse', 'HEAD');

    const bad = run(
      repo.dir,
      ['git', 'commit', '--allow-empty', '-m', 'no prefix here'],
    );
    assert.notEqual(bad.status, 0);
    assert.match(bad.stderr, /Invalid commit message format/);
    assert.equal(git(repo, 'rev-parse', 'HEAD'), before);

    git(repo, 'commit', '--quiet', '--allow-empty', '-m', 'Ft: Add a thing');
    assert.notEqual(git(repo, 'rev-parse', 'HEAD'), before);
  });
});
