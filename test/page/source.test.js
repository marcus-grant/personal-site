/*
 * Structural tests for the footer's source link, built in a repository
 * with a commit and outside any repository.
 * Author: Marcus Grant
 * Created: 2026-12-25
 * License: AGPL-3.0-or-later
 */

import { describe, it, before, after, mock } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { parseHTML } from 'linkedom';

import { git, initRepo } from '../helper/repo.js';
import { buildSite } from '../helper/site.js';
import { GALLERY_INDEX, makeTree } from '../helper/tree.js';

const repoSrc = path.resolve('src');
const site = JSON.parse(
  fs.readFileSync(path.join(repoSrc, '_data/site.json'), 'utf8'),
);

/**
 * Builds a tree, collecting the lines saying the footer has no commit.
 * @param {import('../helper/tree.js').Tree} tree The tree to build.
 * @returns {Promise<{ out: string, said: string[] }>} The output
 * directory and the lines.
 */
async function build(tree) {
  const warn = mock.method(console, 'warn', () => {});

  try {
    const { out } = await buildSite(GALLERY_INDEX, tree);
    const said = warn.mock.calls
      .map((call) => String(call.arguments[0]))
      .filter((line) => line.startsWith('The footer shows no commit: '));
    return { out, said };
  } finally {
    warn.mock.restore();
  }
}

/**
 * Reads the footer's source link from a built page.
 * @param {string} out Output directory.
 * @param {string} page Path of the page within it.
 * @returns {(string | null | undefined)[]} The link's text and address.
 */
function sourceLink(out, page) {
  const html = fs.readFileSync(path.join(out, page), 'utf8');
  const link = parseHTML(html).document.querySelector(
    `footer.footer a[href^="${site.source.href}"]`,
  );
  return [link?.textContent, link?.getAttribute('href')];
}

describe('source link of a renderer with a commit', () => {
  /** @type {import('../helper/tree.js').Tree} */
  let tree;
  /** @type {Awaited<ReturnType<typeof build>>} */
  let built;
  /** @type {(string | null | undefined)[]} */
  let expected;

  before(async () => {
    tree = makeTree(repoSrc);
    const repo = { root: tree.root, dir: tree.site };
    initRepo(repo);

    const hash = git(repo, 'rev-parse', 'HEAD');
    expected = [
      `${site.source.label} (${hash.slice(0, 7)})`,
      `${site.source.href}/tree/${hash}`,
    ];
    built = await build(tree);
  });

  after(() => {
    fs.rmSync(tree.root, { recursive: true, force: true });
  });

  it('shows and opens the commit on the home page', () => {
    assert.deepEqual(sourceLink(built.out, 'index.html'), expected);
    assert.deepEqual(built.said, []);
  });

  it('shows and opens the commit on the gallery page', () => {
    assert.deepEqual(sourceLink(built.out, 'gallery/index.html'), expected);
  });
});

describe('source link of a renderer outside any repository', () => {
  /** @type {import('../helper/tree.js').Tree} */
  let tree;
  /** @type {Awaited<ReturnType<typeof build>>} */
  let built;

  before(async () => {
    tree = makeTree(repoSrc);
    built = await build(tree);
  });

  after(() => {
    fs.rmSync(tree.root, { recursive: true, force: true });
  });

  it('is the plain link, and the build says why once', () => {
    assert.deepEqual(
      sourceLink(built.out, 'index.html'),
      [site.source.label, site.source.href],
    );
    assert.equal(built.said.length, 1, built.said.join('\n'));
  });
});
