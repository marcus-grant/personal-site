/*
 * Temporary renderer trees for build tests: a renderer with its src/
 * and a content checkout beside it.
 * Author: Marcus Grant
 * Created: 2026-12-14
 * License: AGPL-3.0-or-later
 * Revised: 2026-12-24
 */

import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { MOUNT_DIR } from '../../config/content-mount.js';

const repo = fileURLToPath(new URL('../../', import.meta.url));
const fixtureContent = path.join(repo, 'test/fixture/content');
const repoGitignore = path.join(repo, '.gitignore');

/** Absolute path of the filled gallery index fixture. */
export const GALLERY_INDEX = path.join(repo, 'test/fixture/gallery/index.json');

/** Absolute path of the empty gallery index fixture. */
export const GALLERY_EMPTY = path.join(repo, 'test/fixture/gallery/empty.json');

/**
 * @typedef {object} Tree
 * @property {string} root Temporary directory holding the tree.
 * @property {string} site Renderer tree, used as the working directory.
 * @property {string} content Content checkout beside the renderer.
 */

/**
 * Builds a renderer tree and a content checkout whose name extends the
 * renderer's, under the OS temp directory.
 * The renderer gets a copy of src as its src/ and the repository's
 * .gitignore; the content checkout is a copy of the fixture content.
 * A mount at src/content is never copied.
 * @param {string} src Directory copied as the renderer's src/.
 * @returns {Tree} The paths of the tree.
 */
export function makeTree(src) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'build-'));
  const site = path.join(root, 'site');
  const content = path.join(root, 'site-content');
  const mount = path.join(path.resolve(src), MOUNT_DIR);

  fs.cpSync(src, path.join(site, 'src'), {
    recursive: true,
    filter: (from) => path.resolve(from) !== mount,
  });
  fs.cpSync(fixtureContent, content, { recursive: true });
  fs.copyFileSync(repoGitignore, path.join(site, '.gitignore'));
  return { root, site, content };
}
