/*
 * Builds this repository's own src/ in a temporary tree, for structural
 * tests of the built pages.
 * Author: Marcus Grant
 * Created: 2026-12-24
 * License: AGPL-3.0-or-later
 * Revised: 2026-12-25
 */

// @ts-nocheck

import path from 'node:path';
import { fileURLToPath } from 'node:url';
import Eleventy from '@11ty/eleventy';

import { configure } from '../../eleventy.config.js';
import { makeTree } from './tree.js';

const repoSrc = fileURLToPath(new URL('../../src', import.meta.url));

/**
 * @typedef {object} BuiltSite
 * @property {import('./tree.js').Tree} tree The tree the build ran in.
 * The caller deletes its root.
 * @property {string} out Output directory, inside the tree's root.
 * @property {{ url?: string | false }[][]} results What Eleventy's
 * write() returned: the copied files' totals, then the pages.
 */

/**
 * Builds the site with the fixture content and a gallery index.
 * configure() mounts the content at src/content under the working
 * directory, so the build runs in a temp copy of src/, never the repo.
 * The working directory is restored afterwards.
 * @param {string} galleryIndexPath Absolute path of the gallery index.
 * @param {import('./tree.js').Tree} [tree] A tree to build, in place of
 * a new copy of src/. Building it again writes the same output.
 * @returns {Promise<BuiltSite>} The finished build.
 */
export async function buildSite(galleryIndexPath, tree = makeTree(repoSrc)) {
  const out = path.join(tree.root, 'out');
  const cwd = process.cwd();
  process.chdir(tree.site);

  try {
    const elev = new Eleventy(undefined, out, {
      quietMode: true,
      configPath: false,
      config(eleventyConfig) {
        configure(eleventyConfig, {
          contentPath: tree.content,
          galleryIndexPath,
        });
        eleventyConfig.setOutputDirectory(out);
      },
    });
    const results = await elev.write();
    return { tree, out, results };
  } finally {
    process.chdir(cwd);
  }
}
