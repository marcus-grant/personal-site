/*
 * Tests for resolving CONTENT_PATH into Eleventy directories.
 * Author: Marcus Grant
 * Created: 2026-12-09
 * License: AGPL-3.0-or-later
 * Revised: 2026-12-13
 */

import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

import {
  CONTENT_DIRS,
  contentIgnores,
  resolveContentPath,
} from '../../config/content-path.js';

/** @type {string} */
let root;
/** @type {string} */
let cwd;
/** @type {string} */
let content;
/** @type {string} */
let file;

before(() => {
  root = fs.mkdtempSync(path.join(os.tmpdir(), 'content-path-'));
  cwd = path.join(root, 'renderer');
  content = path.join(root, 'content');
  file = path.join(root, 'plain.txt');
  fs.mkdirSync(cwd);
  fs.mkdirSync(content);
  fs.writeFileSync(file, 'not a directory');
});

after(() => {
  fs.rmSync(root, { recursive: true, force: true });
});

describe('resolveContentPath errors', () => {
  it('throws when contentPath is undefined', () => {
    assert.throws(
      () => resolveContentPath(undefined, cwd),
      (e) => e instanceof Error && e.message.includes('CONTENT_PATH'),
    );
  });

  it('throws when contentPath is an empty string', () => {
    assert.throws(
      () => resolveContentPath('', cwd),
      (e) => e instanceof Error && e.message.includes('CONTENT_PATH'),
    );
  });

  it('throws naming a path that does not exist', () => {
    const missing = path.join(root, 'missing');
    assert.throws(
      () => resolveContentPath(missing, cwd),
      (e) =>
        e instanceof Error &&
        e.message.includes('CONTENT_PATH') &&
        e.message.includes(missing),
    );
  });

  it('throws when contentPath is a regular file', () => {
    assert.throws(
      () => resolveContentPath(file, cwd),
      (e) => e instanceof Error && e.message.includes('CONTENT_PATH'),
    );
  });
});

describe('resolveContentPath resolution', () => {
  it('returns an absolute directory unchanged', () => {
    assert.equal(resolveContentPath(content, cwd), content);
  });

  it('resolves a relative directory against cwd', () => {
    assert.equal(resolveContentPath('../content', cwd), content);
  });

  it('gives the same result with a trailing slash', () => {
    assert.equal(resolveContentPath(content + path.sep, cwd), content);
  });
});

describe('contentIgnores', () => {
  /** @type {string} */
  let tree;

  before(() => {
    tree = path.join(root, 'tree');
    fs.mkdirSync(path.join(tree, 'article'), { recursive: true });
    fs.mkdirSync(path.join(tree, 'note'));
    fs.mkdirSync(path.join(tree, 'doc'));
    fs.writeFileSync(path.join(tree, 'README.md'), 'readme');
  });

  it('produces no ignore for allowlisted directories', () => {
    const ignores = contentIgnores(tree, CONTENT_DIRS, cwd);
    assert.ok(!ignores.some((i) => /article|note/.test(i)));
  });

  it('ignores a file as the path and a directory as path/**', () => {
    const ignores = contentIgnores(tree, CONTENT_DIRS, cwd);
    const file = path.relative(cwd, path.join(tree, 'README.md'));
    const dir = path.relative(cwd, path.join(tree, 'doc'));
    assert.deepEqual(ignores.sort(), [`${dir}/**`, file].sort());
  });

  it('returns paths relative to cwd, not to input', () => {
    const ignores = contentIgnores(tree, CONTENT_DIRS, cwd);
    assert.equal(ignores.length, 2);
    for (const ignore of ignores) {
      const bare = ignore.replace(/\/\*\*$/, '');
      assert.ok(fs.existsSync(path.resolve(cwd, bare)));
    }
  });
});
