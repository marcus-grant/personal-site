/*
 * Tests for reading and validating the gallery index.
 * Author: Marcus Grant
 * Created: 2026-12-24
 * License: AGPL-3.0-or-later
 */

import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

import { readGalleryIndex } from '../../config/gallery-index.js';
import { GALLERY_EMPTY, GALLERY_INDEX } from '../helper/tree.js';

const valid = {
  title: 'Example gallery',
  url: 'https://gallery.example/gallery/example/',
  photo_count: 12,
};

/** @type {string} */
let root;

before(() => {
  root = fs.mkdtempSync(path.join(os.tmpdir(), 'gallery-index-'));
});

after(() => {
  fs.rmSync(root, { recursive: true, force: true });
});

/**
 * Writes text to a file in the temporary directory.
 * @param {string} text Text of the file.
 * @returns {string} Absolute path of the file.
 */
function write(text) {
  const file = path.join(root, 'index.json');
  fs.writeFileSync(file, text);
  return file;
}

/**
 * Asserts that reading an index fails with an error naming the variable
 * and every given part.
 * @param {string | undefined} indexPath Path given to the reader.
 * @param {...string} parts Text the message must include.
 */
function assertFails(indexPath, ...parts) {
  assert.throws(
    () => readGalleryIndex(indexPath, root),
    (e) => {
      assert.ok(e instanceof Error);
      for (const part of ['GALLERY_INDEX_PATH', ...parts]) {
        assert.ok(e.message.includes(part), `${part} not in: ${e.message}`);
      }
      return true;
    },
  );
}

describe('readGalleryIndex path errors', () => {
  it('throws when the path is undefined', () => {
    assertFails(undefined, 'not set');
  });

  it('throws when the path is an empty string', () => {
    assertFails('', 'not set');
  });

  it('throws naming a file that does not exist', () => {
    const missing = path.join(root, 'missing.json');
    assertFails(missing, 'does not exist', missing);
  });

  it('throws when the path is a directory', () => {
    assertFails(root, 'not a regular file', root);
  });
});

describe('readGalleryIndex content errors', () => {
  it('throws on invalid JSON without quoting the file', () => {
    const file = write('SECRET=abc123');
    assertFails(file, 'not valid JSON', file);
    assert.throws(
      () => readGalleryIndex(file),
      (e) => e instanceof Error && !/SECRET|abc123/.test(e.message),
    );
  });

  it('throws when the top level is not an array', () => {
    assertFails(write(JSON.stringify(valid)), 'not an array');
  });
});

describe('readGalleryIndex entry errors', () => {
  /** @type {Record<string, [string, unknown]>} */
  const cases = {
    'an empty title': ['title', ''],
    'a title that is not a string': ['title', 7],
    'a missing title': ['title', undefined],
    'a relative URL': ['url', '/gallery/example/'],
    'a non-http URL': ['url', 'ftp://gallery.example/gallery/'],
    'an https URL without slashes': ['url', 'https:gallery/example/'],
    'a URL without a host': ['url', 'https://'],
    'a URL that is not a string': ['url', ['https://gallery.example/']],
    'a missing URL': ['url', undefined],
    'a negative count': ['photo_count', -1],
    'a fractional count': ['photo_count', 1.5],
    'a count as a string': ['photo_count', '12'],
    'a missing count': ['photo_count', undefined],
  };

  for (const [name, [field, value]] of Object.entries(cases)) {
    it(`names the index and ${field} for ${name}`, () => {
      const text = JSON.stringify([valid, { ...valid, [field]: value }]);
      assertFails(write(text), 'entry 1', field);
    });
  }

  for (const value of [null, 'text', []]) {
    it(`names the index of an entry that is ${JSON.stringify(value)}`, () => {
      const text = JSON.stringify([valid, value]);
      assertFails(write(text), 'entry 1', 'not an object');
    });
  }
});

describe('readGalleryIndex result', () => {
  it('returns the entries in file order, allowing unknown keys', () => {
    const list = readGalleryIndex(GALLERY_INDEX);
    assert.deepEqual(
      list.map((e) => [e.title, e.url, e.photo_count]),
      [
        [
          'Mountains & lakes',
          'https://gallery.example/gallery/mountain/?view=grid&page=1',
          12,
        ],
        ['Zoo visit', 'https://gallery.example/gallery/zoo/', 1],
        ['Autumn', 'http://other.example/gallery/autumn/', 0],
      ],
    );
  });

  it('accepts an empty array', () => {
    assert.deepEqual(readGalleryIndex(GALLERY_EMPTY), []);
  });

  it('resolves a relative path against cwd', () => {
    write(JSON.stringify([valid]));
    assert.equal(readGalleryIndex('index.json', root).length, 1);
  });
});
