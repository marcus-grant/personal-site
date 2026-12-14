/*
 * Tests for mounting the content checkout and its permalink rule.
 * Author: Marcus Grant
 * Created: 2026-12-13
 * License: AGPL-3.0-or-later
 */

import { describe, it, before, after, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

import {
  MOUNT_DIR,
  contentPermalink,
  mountContent,
} from '../../config/content-mount.js';

/** @type {string} */
let root;
/** @type {string} */
let target;
/** @type {string} */
let other;
/** @type {string} */
let mount;

before(() => {
  root = fs.mkdtempSync(path.join(os.tmpdir(), 'content-mount-'));
  target = path.join(root, 'site-content');
  other = path.join(root, 'other');
  fs.mkdirSync(target);
  fs.mkdirSync(other);
});

after(() => {
  fs.rmSync(root, { recursive: true, force: true });
});

/**
 * Checks that an error names every given path.
 * @param {...string} paths Paths the message must contain.
 * @returns {(e: unknown) => boolean} An assert.throws validator.
 */
function naming(...paths) {
  return (e) => e instanceof Error && paths.every((p) => e.message.includes(p));
}

describe('mountContent', () => {
  beforeEach(() => {
    const src = path.join(root, 'site', 'src');
    fs.rmSync(path.join(root, 'site'), { recursive: true, force: true });
    fs.mkdirSync(src, { recursive: true });
    mount = path.join(src, 'content');
  });

  it('creates a link to the target when nothing is at the mount', () => {
    mountContent(target, mount);
    assert.ok(fs.lstatSync(mount).isSymbolicLink());
    assert.equal(fs.readlinkSync(mount), target);
  });

  it('stores an absolute target when given a relative one', () => {
    const relative = path.relative(process.cwd(), target);
    mountContent(relative, mount);
    assert.equal(fs.readlinkSync(mount), target);
  });

  it('leaves a link that already points at the target', () => {
    fs.symlinkSync(target, mount, 'dir');
    const before = fs.lstatSync(mount).ino;
    mountContent(target, mount);
    assert.equal(fs.lstatSync(mount).ino, before);
    assert.equal(fs.readlinkSync(mount), target);
  });

  it('replaces a stale link pointing elsewhere', () => {
    fs.symlinkSync(other, mount, 'dir');
    mountContent(target, mount);
    assert.equal(fs.readlinkSync(mount), target);
  });

  it('replaces a dangling link', () => {
    fs.symlinkSync(path.join(root, 'gone'), mount, 'dir');
    mountContent(target, mount);
    assert.equal(fs.readlinkSync(mount), target);
  });

  it('refuses a real directory at the mount and leaves it', () => {
    fs.mkdirSync(mount);
    fs.writeFileSync(path.join(mount, 'keep.md'), 'KEEP');
    assert.throws(() => mountContent(target, mount), naming(mount));
    assert.ok(fs.lstatSync(mount).isDirectory());
    assert.equal(fs.readFileSync(path.join(mount, 'keep.md'), 'utf8'), 'KEEP');
  });

  it('refuses a regular file at the mount and leaves it', () => {
    fs.writeFileSync(mount, 'KEEP');
    assert.throws(() => mountContent(target, mount), naming(mount));
    assert.ok(fs.lstatSync(mount).isFile());
    assert.equal(fs.readFileSync(mount, 'utf8'), 'KEEP');
  });

  it('refuses a target equal to the mount and leaves the link', () => {
    fs.symlinkSync(other, mount, 'dir');
    assert.throws(() => mountContent(mount, mount), naming(mount));
    assert.equal(fs.readlinkSync(mount), other);
  });

  it('refuses a target that contains the mount and leaves it absent', () => {
    const site = path.join(root, 'site');
    const fsRoot = path.parse(root).root;
    for (const ancestor of [site, fsRoot]) {
      assert.throws(
        () => mountContent(ancestor, mount),
        naming(ancestor, mount),
      );
      assert.throws(() => fs.lstatSync(mount));
    }
  });
});

describe('contentPermalink', () => {
  /**
   * Builds the permalink data Eleventy passes for a page.
   * @param {string} filePathStem Input-relative stem of the page.
   * @returns {{ page: { filePathStem: string } }} Permalink data.
   */
  const page = (filePathStem) => ({ page: { filePathStem } });

  it('maps a mounted index page to its folder', () => {
    const stem = `/${MOUNT_DIR}/article/2026/fixture-post/index`;
    assert.equal(
      contentPermalink(page(stem)),
      '/article/2026/fixture-post/index.html',
    );
  });

  it('maps a mounted non-index page to stem/index.html', () => {
    const stem = `/${MOUNT_DIR}/note/2026/short`;
    assert.equal(
      contentPermalink(page(stem)),
      '/note/2026/short/index.html',
    );
  });

  it('returns undefined for a renderer page', () => {
    assert.equal(contentPermalink(page('/page')), undefined);
    assert.equal(contentPermalink(page('/about/index')), undefined);
  });

  it('returns undefined for a page named like the mount', () => {
    for (const stem of [`/${MOUNT_DIR}s/x`, `/${MOUNT_DIR}-guide`]) {
      assert.equal(contentPermalink(page(stem)), undefined, stem);
    }
  });
});
