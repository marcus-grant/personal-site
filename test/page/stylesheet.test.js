/*
 * Tests for the stylesheets the built pages link, and for the directory
 * the build publishes them to.
 * Author: Marcus Grant
 * Created: 2026-12-25
 * License: AGPL-3.0-or-later
 */

import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseHTML } from 'linkedom';

import { buildSite } from '../helper/site.js';
import { GALLERY_INDEX, makeTree } from '../helper/tree.js';

/** @typedef {import('../helper/tree.js').Tree} Tree */

const repoSrc = fileURLToPath(new URL('../../src', import.meta.url));
const PICO = '/css/pico-XCAQRRCZ.css';
const PAGES = ['index.html', 'gallery/index.html'];

/**
 * Writes a stylesheet of the renderer's own into a tree.
 * @param {Tree} tree The tree to write into.
 * @param {string} name File name of the stylesheet.
 * @param {string} text Its contents.
 */
function writeSheet(tree, name, text) {
  const dir = path.join(tree.site, 'src/css');
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, name), text);
}

/**
 * Reads the stylesheet links of a built page.
 * @param {string} out Output directory of the build.
 * @param {string} page Path of the page within it.
 * @returns {string[]} The hrefs, in document order.
 */
function links(out, page) {
  const html = fs.readFileSync(path.join(out, page), 'utf8');
  const { document } = parseHTML(html);
  return [...document.querySelectorAll('head link[rel="stylesheet"]')]
    .map((link) => link.getAttribute('href') ?? '');
}

/**
 * Lists the published stylesheets of a build.
 * @param {string} out Output directory of the build.
 * @returns {string[]} Their URL paths, sorted.
 */
function published(out) {
  return fs.readdirSync(path.join(out, 'css'))
    .map((name) => `/css/${name}`)
    .sort();
}

/**
 * Takes the source stem out of a published URL path.
 * @param {string} href The URL path.
 * @returns {string} The stem.
 */
function stem(href) {
  return path.basename(href).replace(/-[0-9A-Z]{8}\.css$/, '');
}

describe('stylesheets on the built pages', () => {
  const tree = makeTree(repoSrc);
  /** @type {string} */
  let out;

  before(async () => {
    // 9 and 100 sort the other way round as text.
    writeSheet(tree, '100-probe.css', 'a {}\n');
    writeSheet(tree, '9-probe.css', 'b {}\n');
    ({ out } = await buildSite(GALLERY_INDEX, tree));
  });

  after(() => {
    fs.rmSync(tree.root, { recursive: true, force: true });
  });

  for (const page of PAGES) {
    it(`${page}: points every link at a file in the output`, () => {
      const found = links(out, page);

      assert.ok(found.length > 0, 'no stylesheet links');
      for (const href of found) {
        assert.ok(fs.existsSync(path.join(out, href)), href);
      }
    });

    it(`${page}: links Pico first, then own sheets by number`, () => {
      const [first, ...own] = links(out, page);
      const numbers = own.map((href) => parseInt(stem(href), 10));

      assert.equal(first, PICO);
      assert.equal(
        own.length,
        fs.readdirSync(path.join(tree.site, 'src/css')).length,
      );
      assert.equal(stem(own[0] ?? ''), '9-probe');
      assert.equal(stem(own.at(-1) ?? ''), '100-probe');
      assert.deepEqual(numbers, [...numbers].sort((a, b) => a - b));
    });
  }

  it('publishes the linked files and nothing else', () => {
    assert.deepEqual(published(out), links(out, 'index.html').sort());
  });
});

describe('a second build into the same output', () => {
  const tree = makeTree(repoSrc);
  /** @type {string[]} */
  let first;
  /** @type {string} */
  let out;

  before(async () => {
    writeSheet(tree, '90-changed.css', 'a {}\n');
    writeSheet(tree, '91-removed.css', 'b {}\n');
    ({ out } = await buildSite(GALLERY_INDEX, tree));
    first = published(out);

    writeSheet(tree, '90-changed.css', 'c {}\n');
    fs.rmSync(path.join(tree.site, 'src/css/91-removed.css'));
    await buildSite(GALLERY_INDEX, tree);
  });

  after(() => {
    fs.rmSync(tree.root, { recursive: true, force: true });
  });

  it("leaves only the second build's stylesheets", () => {
    const second = published(out);
    const stale = first.filter((href) => /^9[01]-/.test(stem(href)));

    assert.equal(stale.length, 2);
    for (const href of stale) assert.ok(!second.includes(href), href);
    for (const page of PAGES) {
      assert.deepEqual(links(out, page).sort(), second);
    }
  });
});

describe('a stylesheet without a number', () => {
  const tree = makeTree(repoSrc);

  after(() => {
    fs.rmSync(tree.root, { recursive: true, force: true });
  });

  it('fails the build, naming the file', async () => {
    writeSheet(tree, 'plain.css', 'a {}\n');

    await assert.rejects(buildSite(GALLERY_INDEX, tree), /plain\.css/);
  });
});
