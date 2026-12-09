/*
 * Tests for resolving CONTENT_PATH into Eleventy directories.
 * Author: Marcus Grant
 * Created: 2026-12-09
 * License: AGPL-3.0-or-later
 */

import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

import { resolveContentDirs } from '../../config/content-path.js';

const renderer = {
  includes: 'src/_include',
  layouts: 'src/_layout',
  data: 'src/_data',
};

let root;
let cwd;
let content;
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

describe('resolveContentDirs errors', () => {
  const opts = () => ({ ...renderer, cwd });

  it('throws when contentPath is undefined', () => {
    assert.throws(
      () => resolveContentDirs(undefined, opts()),
      (e) => e instanceof Error && e.message.includes('CONTENT_PATH'),
    );
  });

  it('throws when contentPath is an empty string', () => {
    assert.throws(
      () => resolveContentDirs('', opts()),
      (e) => e instanceof Error && e.message.includes('CONTENT_PATH'),
    );
  });

  it('throws naming a path that does not exist', () => {
    const missing = path.join(root, 'missing');
    assert.throws(
      () => resolveContentDirs(missing, opts()),
      (e) =>
        e instanceof Error &&
        e.message.includes('CONTENT_PATH') &&
        e.message.includes(missing),
    );
  });

  it('throws when contentPath is a regular file', () => {
    assert.throws(
      () => resolveContentDirs(file, opts()),
      (e) => e instanceof Error && e.message.includes('CONTENT_PATH'),
    );
  });
});

describe('resolveContentDirs resolution', () => {
  const opts = () => ({ ...renderer, cwd });

  it('returns an absolute directory unchanged', () => {
    assert.equal(resolveContentDirs(content, opts()).input, content);
  });

  it('resolves a relative directory against cwd', () => {
    const result = resolveContentDirs('../content', opts());
    assert.equal(result.input, content);
  });

  it('gives the same result with a trailing slash', () => {
    const plain = resolveContentDirs(content, opts());
    const slashed = resolveContentDirs(content + path.sep, opts());
    assert.deepEqual(slashed, plain);
  });
});

describe('resolveContentDirs renderer directories', () => {
  for (const name of ['includes', 'layouts', 'data']) {
    it(`makes ${name} relative to input`, () => {
      const options = { ...renderer, cwd };
      const result = resolveContentDirs(content, options);
      assert.ok(result[name].startsWith('..'));
      assert.equal(
        path.resolve(result.input, result[name]),
        path.resolve(options.cwd, options[name]),
      );
    });
  }
});
