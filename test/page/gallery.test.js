/*
 * Structural tests for the gallery page, built from a filled and an
 * empty gallery index.
 * Author: Marcus Grant
 * Created: 2026-12-24
 * License: AGPL-3.0-or-later
 * Revised: 2026-12-25
 */

import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { parseHTML } from 'linkedom';

import { buildSite } from '../helper/site.js';
import { GALLERY_EMPTY, GALLERY_INDEX } from '../helper/tree.js';

/** @typedef {ReturnType<typeof parseHTML>['document']} ParsedDocument */

const site = JSON.parse(
  fs.readFileSync(path.resolve('src/_data/site.json'), 'utf8'),
);

/** @type {import('../../config/gallery-index.js').GalleryEntry[]} */
const gallery = JSON.parse(fs.readFileSync(GALLERY_INDEX, 'utf8'));

/**
 * Builds the site and parses its gallery page.
 * @param {string} galleryIndexPath Absolute path of the gallery index.
 * @returns {Promise<{ root: string, document?: ParsedDocument }>}
 * The directory to delete, and the page when the build wrote one.
 */
async function buildPage(galleryIndexPath) {
  const { tree, out } = await buildSite(galleryIndexPath);
  const file = path.join(out, 'gallery/index.html');
  const document = fs.existsSync(file)
    ? parseHTML(fs.readFileSync(file, 'utf8')).document
    : undefined;
  return { root: tree.root, document };
}

describe('gallery page', () => {
  /** @type {Awaited<ReturnType<typeof buildPage>>} */
  let page;

  before(async () => {
    page = await buildPage(GALLERY_INDEX);
  });

  after(() => {
    fs.rmSync(page.root, { recursive: true, force: true });
  });

  it('is written to /gallery/ with a heading', () => {
    const heading = page.document?.querySelector('body > main > h1');
    assert.equal(heading?.textContent, 'Galleries');
  });

  it('is titled Galleries, then the site title', () => {
    const title = page.document?.querySelector('title');
    assert.equal(title?.textContent, `Galleries - ${site.title}`);
  });

  it('links each title to its URL, in the order of the index', () => {
    const links = page.document?.querySelectorAll('main .gallery__entry > a');
    assert.deepEqual(
      [...links ?? []].map((a) => [a.textContent, a.getAttribute('href')]),
      gallery.map((g) => [g.title, g.url]),
    );
  });

  it('shows each photo count, in the order of the index', () => {
    const counts = page.document?.querySelectorAll('main .gallery__count');
    assert.deepEqual(
      [...counts ?? []].map((el) => el.textContent),
      ['12 photos', '1 photo', '0 photos'],
    );
  });

  it('carries the site links in its header', () => {
    const links = page.document?.querySelectorAll('nav.navbar__menu a');
    assert.deepEqual(
      [...links ?? []].map((a) => [a.textContent, a.getAttribute('href')]),
      [['Posts', '/post/'], ['About', '/about/'], ['Galleries', '/gallery/']],
    );
  });
});

describe('gallery page with an empty index', () => {
  /** @type {Awaited<ReturnType<typeof buildPage>>} */
  let page;

  before(async () => {
    page = await buildPage(GALLERY_EMPTY);
  });

  after(() => {
    fs.rmSync(page.root, { recursive: true, force: true });
  });

  it('says there are no galleries, and renders no list', () => {
    const main = page.document?.querySelector('main');
    assert.equal(
      main?.querySelector('.gallery__empty')?.textContent,
      'No galleries yet.',
    );
    assert.equal(main?.querySelector('ul, ol'), null);
  });
});
