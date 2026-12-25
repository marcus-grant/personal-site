/*
 * Structural tests for the home page built on the base layout.
 * Author: Marcus Grant
 * Created: 2026-12-13
 * License: AGPL-3.0-or-later
 * Revised: 2026-12-25
 */

import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { parseHTML } from 'linkedom';

import { MOUNT_DIR } from '../../config/content-mount.js';
import { buildSite } from '../helper/site.js';
import { GALLERY_INDEX } from '../helper/tree.js';

/** @typedef {import('../helper/site.js').BuiltSite} BuiltSite */

const repoSrc = path.resolve('src');
const site = JSON.parse(
  fs.readFileSync(path.join(repoSrc, '_data/site.json'), 'utf8'),
);

/** @type {BuiltSite['tree']} */
let tree;
/** @type {BuiltSite['out']} */
let out;
/** @type {BuiltSite['results']} */
let results;
/** @type {string} */
let html;
/** @type {ReturnType<typeof parseHTML>['document']} */
let document;

before(async () => {
  ({ tree, out, results } = await buildSite(GALLERY_INDEX));

  html = fs.readFileSync(path.join(out, 'index.html'), 'utf8');
  ({ document } = parseHTML(html));
});

after(() => {
  if (tree) {
    fs.rmSync(tree.root, { recursive: true, force: true });
  }
});

describe('home page', () => {
  it('shows the site title in the body', () => {
    assert.ok(document.body.textContent.includes(site.title));
  });

  it('is untouched by the content permalink rule: it writes to index.html at the output root', () => {
    assert.ok(fs.existsSync(path.join(out, 'index.html')));
    assert.ok(!fs.existsSync(path.join(out, 'index/index.html')));
    assert.ok(!fs.existsSync(path.join(out, MOUNT_DIR)));

    const urls = results.flat().map((r) => r.url);
    assert.ok(urls.includes('/'), String(urls));
  });
});

describe('base layout', () => {
  it('opens with a doctype, after any leading whitespace', () => {
    assert.ok(html.trimStart().startsWith('<!DOCTYPE html>'));
  });

  it('sets the html lang from the site language', () => {
    assert.equal(document.documentElement.getAttribute('lang'), site.language);
  });

  it('declares a UTF-8 charset as the first child of the head', () => {
    const first = document.head.firstElementChild;
    assert.equal(first?.tagName, 'META');
    assert.equal(first?.getAttribute('charset')?.toLowerCase(), 'utf-8');
  });

  it('sets the standard viewport', () => {
    const viewport = document.querySelector('meta[name="viewport"]');
    assert.equal(
      viewport?.getAttribute('content'),
      'width=device-width, initial-scale=1',
    );
  });

  it('has exactly one title, the site title', () => {
    const titles = document.querySelectorAll('title');
    assert.equal(titles.length, 1);
    assert.equal(titles[0].textContent, site.title);
  });

  it('writes nothing from the includes directory to the output', () => {
    // Guards Eleventy's behaviour; the partial in the tree gives it meaning.
    assert.ok(
      fs.existsSync(path.join(tree.site, 'src/_include/shared/navbar.html')),
    );
    assert.ok(!fs.existsSync(path.join(out, '_include')));
  });
});

describe('header', () => {
  it('links the site title to the home page', () => {
    const title = document.querySelector(
      'body > header.navbar > .navbar__inner > a.navbar__title',
    );
    assert.equal(title?.getAttribute('href'), '/');
    assert.equal(title?.textContent, site.title);
  });

  it('links to Posts, About and Galleries, which the build writes', () => {
    const links = [...document.querySelectorAll('nav.navbar__menu a')];
    assert.deepEqual(
      links.map((a) => a.textContent),
      ['Posts', 'About', 'Galleries'],
    );
    for (const link of links) {
      const href = link.getAttribute('href') ?? '';
      assert.ok(fs.existsSync(path.join(out, href, 'index.html')), href);
    }
  });

  it('renders no trail nav when the trail is empty', () => {
    assert.ok(document.querySelector('body > header.navbar'));
    assert.equal(document.querySelector('.navbar__trail'), null);
  });
});

describe('footer', () => {
  it('states the copyright holder', () => {
    const footer = document.querySelector('body > footer.footer');
    assert.ok(footer?.textContent.includes(`Copyright ${site.author}`));
  });

  it('links each license name to its text', () => {
    assert.ok(site.license.length > 0);
    for (const license of site.license) {
      const link = document.querySelector(
        `footer.footer a[href="${license.href}"]`,
      );
      assert.equal(link?.textContent, license.name);
    }
  });

  it('links to the renderer source repository', () => {
    const link = document.querySelector(
      `footer.footer a[href="${site.source.href}"]`,
    );
    assert.equal(link?.textContent, site.source.label);
  });

  it('links to the colophon, which the build writes', () => {
    const link = document.querySelector('footer.footer a[href="/colophon/"]');
    assert.equal(link?.textContent, 'Colophon');
    assert.ok(fs.existsSync(path.join(out, 'colophon/index.html')));
  });
});

describe('main', () => {
  it('holds the page content', () => {
    const heading = document.querySelector('body > main > h1');
    assert.equal(heading?.textContent, site.title);
  });

  it('sits between the header and the footer', () => {
    const order = [...document.body.children].map((el) => el.tagName);
    assert.deepEqual(order, ['HEADER', 'MAIN', 'FOOTER']);
  });
});
