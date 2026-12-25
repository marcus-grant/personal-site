/*
 * Structural tests for the home page's h-card, built from made-up
 * identity data.
 * Author: Marcus Grant
 * Created: 2026-12-25
 * License: AGPL-3.0-or-later
 */

import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { parseHTML } from 'linkedom';

import { buildSite } from '../helper/site.js';
import { GALLERY_INDEX, makeTree } from '../helper/tree.js';

/** @typedef {ReturnType<typeof parseHTML>['document']} ParsedDocument */

/**
 * @typedef {object} Identity
 * @property {string} name Name, or empty for no h-card.
 * @property {string} photo Address of the photo, or empty.
 * @property {string} pronoun Pronouns, or empty.
 * @property {string} note Short bio, or empty.
 */

const repoSrc = path.resolve('src');
const site = JSON.parse(
  fs.readFileSync(path.join(repoSrc, '_data/site.json'), 'utf8'),
);

/** @type {Identity} */
const ADA = {
  name: 'Ada Example',
  photo: 'https://ada.example/photo.jpg',
  pronoun: 'they/them',
  note: 'Writes about engines.',
};

/**
 * Builds the site with an identity data file of the test's own, and
 * parses its home page.
 * The file is written in the temporary tree, never in the repository.
 * @param {Identity} identity Contents of the data file.
 * @returns {Promise<ParsedDocument>} The home page.
 */
async function homePage(identity) {
  const tree = makeTree(repoSrc);

  try {
    fs.writeFileSync(
      path.join(tree.site, 'src/_data/identity.json'),
      JSON.stringify(identity),
    );
    const { out } = await buildSite(GALLERY_INDEX, tree);
    const html = fs.readFileSync(path.join(out, 'index.html'), 'utf8');
    return parseHTML(html).document;
  } finally {
    fs.rmSync(tree.root, { recursive: true, force: true });
  }
}

describe('h-card on the home page', () => {
  it('shows each field that is set, in order', async () => {
    const document = await homePage(ADA);
    const card = document.querySelector('body > main > h1 + section.h-card');
    const fields = [...card?.children ?? []].slice(0, 4);

    assert.deepEqual(
      fields.map((el) => [el.tagName, el.className]),
      [['IMG', 'u-photo'], ['P', ''], ['P', 'p-pronoun'], ['P', 'p-note']],
    );
    const [photo, name, pronoun, note] = fields;
    assert.equal(photo?.getAttribute('src'), ADA.photo);
    assert.equal(photo?.getAttribute('alt'), '');

    const link = name?.firstElementChild;
    assert.deepEqual(
      [link?.tagName, link?.className, link?.getAttribute('href')],
      ['A', 'p-name u-url', `${site.url}/`],
    );
    assert.equal(link?.textContent, ADA.name);
    assert.equal(pronoun?.textContent, ADA.pronoun);
    assert.equal(note?.textContent, ADA.note);
  });

  // One test: that there is no h-card is true before the code exists.
  it('shows only the name when that is all there is, and nothing without it', async () => {
    const named = await homePage({
      name: ADA.name,
      photo: '',
      pronoun: '',
      note: '',
    });
    assert.deepEqual(
      [...named.querySelectorAll('.h-card *')].map((el) => el.tagName),
      ['P', 'A'],
    );

    const unnamed = await homePage({ ...ADA, name: '' });
    assert.equal(unnamed.querySelector('.h-card'), null);
  });
});
