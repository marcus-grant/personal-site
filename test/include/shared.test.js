/*
 * Conformance tests for the shared partials: each renders identically
 * under Nunjucks and Jinja2 from the same fixture.
 * Author: Marcus Grant
 * Created: 2026-12-22
 * License: AGPL-3.0-or-later
 * Revised: 2026-12-25
 */

import { describe, it, before } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import nunjucks from 'nunjucks';
import { parseHTML } from 'linkedom';

import { renderJinja } from '../helper/jinja.js';

/**
 * @typedef {object} Case
 * @property {string} name Name of the fixture case.
 * @property {string} partial File name of the shared partial.
 * @property {object} context Render context for the partial.
 */

/**
 * @typedef {object} Link
 * @property {string} href Link target.
 * @property {string} label Link text.
 */

/**
 * @typedef {object} Navbar
 * @property {string} title Site title.
 * @property {string} href Home URL.
 * @property {Link[]} link Site links.
 * @property {Link[]} trail Breadcrumb trail.
 */

/**
 * @typedef {object} Footer
 * @property {Link} source The source link.
 * @property {Link[]} link Page links.
 */

/**
 * @typedef {object} Gallery
 * @property {{ title: string, url: string, photo_count: number }[]} entry
 * The galleries, in display order.
 */

/** @typedef {ReturnType<typeof parseHTML>['document']} ParsedDocument */

const repo = fileURLToPath(new URL('../../', import.meta.url));
const include = path.join(repo, 'src/_include');
const shared = path.join(include, 'shared');

/** @type {Case[]} */
const cases = JSON.parse(
  fs.readFileSync(path.join(repo, 'test/fixture/shared/context.json'), 'utf8'),
).case;

/**
 * Finds a fixture case by name.
 * @param {string} name Name of the case.
 * @returns {Case} The case.
 * @throws {Error} When the fixture has no case of that name.
 */
function fixtureCase(name) {
  const found = cases.find((c) => c.name === name);
  if (!found) {
    throw new Error(`No fixture case named ${name}`);
  }
  return found;
}

/**
 * Renders a shared partial under Nunjucks with autoescape on, the
 * Nunjucks default that Eleventy leaves in place.
 * @param {Case} c The fixture case.
 * @returns {string} The rendered output.
 */
function renderNunjucks(c) {
  const env = new nunjucks.Environment(
    new nunjucks.FileSystemLoader(include),
    { autoescape: true },
  );
  return env.render(`shared/${c.partial}`, c.context);
}

/**
 * Renders a shared partial under Jinja2, unchanged.
 * @param {Case} c The fixture case.
 * @returns {string} The rendered output.
 */
function renderJinjaRaw(c) {
  return renderJinja(include, `shared/${c.partial}`, c.context);
}

/**
 * Aligns Jinja2 output with Nunjucks output for comparison.
 * The one verified divergence between the engines' escapers: markupsafe
 * writes a double quote as &#34;, Nunjucks as &quot;.
 * Nothing else is rewritten; every other byte must already match.
 * @param {string} out Jinja2 output.
 * @returns {string} The output with &#34; written as &quot;.
 */
function alignQuote(out) {
  return out.replaceAll('&#34;', '&quot;');
}

/**
 * Parses a rendered fragment into a document.
 * @param {string} fragment Rendered HTML fragment.
 * @returns {ParsedDocument} A document whose body holds the fragment.
 */
function parse(fragment) {
  return parseHTML(`<!DOCTYPE html><html><body>${fragment}</body></html>`)
    .document;
}

describe('shared partials', () => {
  it('has at least one partial, and a fixture case for every partial', () => {
    const partials = fs.readdirSync(shared).sort();
    assert.ok(partials.length > 0);
    for (const partial of partials) {
      assert.ok(
        cases.some((c) => c.partial === partial),
        `no fixture case for ${partial}`,
      );
    }
  });

  for (const c of cases) {
    it(`${c.name}: renders byte-identically under Nunjucks and Jinja2`, () => {
      const njk = renderNunjucks(c);
      assert.ok(njk.trim().length > 0);
      assert.equal(alignQuote(renderJinjaRaw(c)), njk);
    });
  }

  it('the Jinja2 output carries the &#34; the comparison rewrites', () => {
    const c = fixtureCase('navbar');
    assert.ok(renderJinjaRaw(c).includes('&#34;'));
    assert.ok(renderNunjucks(c).includes('&quot;'));
  });
});

describe('navbar partial', () => {
  const c = fixtureCase('navbar');
  const { navbar } = /** @type {{ navbar: Navbar }} */ (c.context);
  /** @type {ParsedDocument} */
  let document;

  before(() => {
    document = parse(renderNunjucks(c));
  });

  it('links the title, escaped once, to the given href', () => {
    const title = document.querySelector(
      'header.navbar > .navbar__inner > a.navbar__title',
    );
    assert.equal(title?.getAttribute('href'), navbar.href);
    assert.equal(title?.textContent, navbar.title);
  });

  it('renders the trail as a labelled nav holding an ordered list of crumbs', () => {
    const nav = document.querySelector('.navbar__inner > nav.navbar__trail');
    assert.ok(nav?.getAttribute('aria-label'));

    const links = [...document.querySelectorAll(
      'nav.navbar__trail > ol > li.navbar__crumb > a',
    )];
    assert.deepEqual(
      links.map((a) => [a.getAttribute('href'), a.textContent]),
      navbar.trail.map((t) => [t.href, t.label]),
    );
  });

  it('marks only the last crumb as the current page', () => {
    const current = [...document.querySelectorAll(
      'li.navbar__crumb > a',
    )].map((a) => a.getAttribute('aria-current'));
    assert.deepEqual(current, [null, 'page']);
  });

  it('renders no trail nav and no list when the trail is empty', () => {
    const empty = parse(renderNunjucks(fixtureCase('navbar-empty-trail')));
    assert.ok(empty.querySelector('a.navbar__title'));
    assert.equal(empty.querySelector('.navbar__trail'), null);
    assert.equal(empty.querySelector('ol'), null);
  });
});

describe('navbar site links', () => {
  const c = fixtureCase('navbar');
  const { navbar } = /** @type {{ navbar: Navbar }} */ (c.context);

  it('renders the links, escaped once, in their own nav, in order', () => {
    const links = [...parse(renderNunjucks(c)).querySelectorAll(
      'header.navbar nav.navbar__menu > ul > li.navbar__link > a',
    )];
    assert.deepEqual(
      links.map((a) => [a.getAttribute('href'), a.textContent]),
      navbar.link.map((l) => [l.href, l.label]),
    );
  });

  it('labels the site nav differently from the breadcrumb nav', () => {
    const document = parse(renderNunjucks(c));
    const menu = document.querySelector('nav.navbar__menu')
      ?.getAttribute('aria-label');
    const trail = document.querySelector('nav.navbar__trail')
      ?.getAttribute('aria-label');
    assert.ok(menu);
    assert.ok(trail);
    assert.notEqual(menu, trail);
  });

  it('renders the site nav with links, whatever the trail, and none without', () => {
    const linked = parse(renderNunjucks(fixtureCase('navbar-empty-trail')));
    assert.equal(linked.querySelectorAll('nav').length, 1);
    assert.ok(linked.querySelector('nav.navbar__menu'));

    const empty = parse(renderNunjucks(fixtureCase('navbar-empty-link')));
    assert.equal(empty.querySelectorAll('nav').length, 1);
    assert.ok(empty.querySelector('nav.navbar__trail'));
    assert.equal(empty.querySelector('ul'), null);
  });
});

describe('footer partial', () => {
  it('renders the links in order after the source link, if it has any', () => {
    const c = fixtureCase('footer');
    const { footer } = /** @type {{ footer: Footer }} */ (c.context);
    const links = [...parse(renderNunjucks(c)).querySelectorAll(
      'footer.footer > p > a',
    )];
    const source = links.findIndex(
      (a) => a.getAttribute('href') === footer.source.href,
    );

    assert.deepEqual(
      links.slice(source + 1).map((a) => [
        a.getAttribute('href'),
        a.textContent,
      ]),
      footer.link.map((l) => [l.href, l.label]),
    );

    const context = { footer: { ...footer, link: [] } };
    const empty = parse(renderNunjucks({ ...c, context }));
    assert.equal(
      empty.querySelector('footer.footer > p')?.lastChild?.textContent,
      footer.source.label,
    );
  });
});

describe('gallery partial', () => {
  it('links each title, escaped once, to its URL, in order', () => {
    const c = fixtureCase('gallery');
    const { gallery } = /** @type {{ gallery: Gallery }} */ (c.context);
    const links = [...parse(renderNunjucks(c)).querySelectorAll(
      '.gallery > ul.gallery__list > li.gallery__entry > a.gallery__link',
    )];
    assert.deepEqual(
      links.map((a) => [a.getAttribute('href'), a.textContent]),
      gallery.entry.map((e) => [e.url, e.title]),
    );
  });

  it('writes "1 photo" for one and "N photos" otherwise', () => {
    const document = parse(renderNunjucks(fixtureCase('gallery')));
    const counts = [...document.querySelectorAll(
      'li.gallery__entry > .gallery__count',
    )].map((el) => el.textContent);
    assert.deepEqual(counts, ['12 photos', '1 photo', '0 photos']);
  });

  it('renders a message and no list when there are no entries', () => {
    const empty = parse(renderNunjucks(fixtureCase('gallery-empty')));
    assert.equal(
      empty.querySelector('.gallery > .gallery__empty')?.textContent,
      'No galleries yet.',
    );
    assert.equal(empty.querySelector('ul, ol'), null);
  });
});
