/*
 * Structural tests for the markdown pages in src/page/, and for what
 * the built pages share.
 * Author: Marcus Grant
 * Created: 2026-12-25
 * License: AGPL-3.0-or-later
 */

import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { parseHTML } from 'linkedom';

import { buildSite } from '../helper/site.js';
import { GALLERY_INDEX } from '../helper/tree.js';

/** @typedef {ReturnType<typeof parseHTML>['document']} ParsedDocument */

const site = JSON.parse(
  fs.readFileSync(path.resolve('src/_data/site.json'), 'utf8'),
);

/** @type {Awaited<ReturnType<typeof buildSite>>} */
let built;

before(async () => {
  built = await buildSite(GALLERY_INDEX);
});

after(() => {
  if (built) {
    fs.rmSync(built.tree.root, { recursive: true, force: true });
  }
});

/**
 * Parses a file of the build.
 * @param {string} file Path of the file within the output.
 * @returns {ParsedDocument} The parsed document.
 */
function parsePage(file) {
  const html = fs.readFileSync(path.join(built.out, file), 'utf8');
  return parseHTML(html).document;
}

/**
 * Reads the heading and title of a built page.
 * @param {string} file Path of the page within the output.
 * @returns {(string | null | undefined)[]} The heading, then the title.
 */
function headingAndTitle(file) {
  const document = parsePage(file);
  return [
    document.querySelector('body > main > h1')?.textContent,
    document.querySelector('title')?.textContent,
  ];
}

describe('about page', () => {
  it('is written to /about/ with its heading and title', () => {
    assert.deepEqual(
      headingAndTitle('about/index.html'),
      ['About', `About - ${site.title}`],
    );
  });
});

describe('posts page', () => {
  it('is written to /post/ with its heading and title', () => {
    assert.deepEqual(
      headingAndTitle('post/index.html'),
      ['Posts', `Posts - ${site.title}`],
    );
  });
});

describe('colophon page', () => {
  it('is written to /colophon/ with its heading and title', () => {
    assert.deepEqual(
      headingAndTitle('colophon/index.html'),
      ['Colophon', `Colophon - ${site.title}`],
    );
  });

  // The address comes from a function: the real build runs markdown
  // through no template engine, and the test build does not.
  it('has its address computed by a function', async () => {
    const { default: data } = await import('../../src/page/page.11tydata.js');

    assert.equal(
      data.permalink({ page: { filePathStem: '/page/colophon' } }),
      '/colophon/',
    );
  });
});

describe('webmention endpoint', () => {
  // Content pages have no layout yet, so only these have a head.
  it('declares the webmention endpoint once on each page with a head', () => {
    for (const file of [
      'index.html',
      'about/index.html',
      'colophon/index.html',
      'gallery/index.html',
      'post/index.html',
    ]) {
      const links = parsePage(file).querySelectorAll(
        'head > link[rel="webmention"]',
      );

      assert.deepEqual(
        [...links].map((link) => link.getAttribute('href')),
        ['https://webmention.io/marcusgrant.se/webmention'],
        file,
      );
    }
  });
});

describe('every built page', () => {
  it('holds no script element', () => {
    const files = fs.readdirSync(built.out, {
      recursive: true,
      encoding: 'utf8',
    }).filter((file) => file.endsWith('.html'));

    // Shows that the walk reached a page in src/page/.
    assert.ok(files.includes('colophon/index.html'), String(files));
    for (const file of files) {
      assert.equal(parsePage(file).querySelector('script'), null, file);
    }
  });
});
