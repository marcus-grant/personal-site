/*
 * Read and validate the gallery index named by GALLERY_INDEX_PATH.
 * Author: Marcus Grant
 * Created: 2026-12-24
 * License: AGPL-3.0-or-later
 */

import fs from 'node:fs';
import path from 'node:path';

/**
 * @typedef {object} GalleryEntry
 * @property {string} title Title of the gallery.
 * @property {string} url Absolute http or https URL of the gallery.
 * @property {number} photo_count Number of photos in the gallery.
 */

/**
 * Tells whether a value is an absolute http or https URL.
 * The slashes are checked too: the URL parser accepts https:example,
 * which a browser on an https page resolves as a relative link.
 * @param {unknown} value The value to check.
 * @returns {boolean} True for an absolute http or https URL.
 */
function isWebUrl(value) {
  return (
    typeof value === 'string' &&
    /^https?:\/\//i.test(value) &&
    URL.canParse(value)
  );
}

/**
 * Checks one entry of the gallery index.
 * @param {unknown} entry The entry to check.
 * @param {number} index Position of the entry in the file.
 * @returns {void}
 * @throws {Error} Naming GALLERY_INDEX_PATH, the index and the field.
 */
function checkEntry(entry, index) {
  const where = `GALLERY_INDEX_PATH entry ${index}`;

  if (typeof entry !== 'object' || entry === null || Array.isArray(entry)) {
    throw new Error(`${where} is not an object`);
  }

  const { title, url, photo_count: count } =
  /** @type {Record<string, unknown>} */ (entry);

  if (typeof title !== 'string' || title === '') {
    throw new Error(`${where}: title must be a non-empty string`);
  }

  if (!isWebUrl(url)) {
    throw new Error(`${where}: url must be an absolute http or https URL`);
  }

  if (typeof count !== 'number' || !Number.isInteger(count) || count < 0) {
    throw new Error(`${where}: photo_count must be an integer, zero or more`);
  }
}

/**
 * Returns the validated entries of the gallery index, in file order.
 * @param {string | undefined} indexPath Path to the gallery index.
 * @param {string} [cwd] Base for a relative path.
 * Defaults to process.cwd().
 * @returns {GalleryEntry[]} The entries.
 * @throws {Error} Naming GALLERY_INDEX_PATH when it is unset, missing,
 * not a regular file, or when its content is not a valid index.
 */
export function readGalleryIndex(indexPath, cwd = process.cwd()) {
  if (typeof indexPath !== 'string' || indexPath === '') {
    throw new Error('GALLERY_INDEX_PATH is not set');
  }

  const file = path.resolve(cwd, indexPath);
  let stat;
  try {
    stat = fs.statSync(file);
  } catch {
    throw new Error(`GALLERY_INDEX_PATH does not exist: ${file}`);
  }

  if (!stat.isFile()) {
    throw new Error(`GALLERY_INDEX_PATH is not a regular file: ${file}`);
  }

  let text;
  try {
    text = fs.readFileSync(file, 'utf8');
  } catch {
    throw new Error(`GALLERY_INDEX_PATH cannot be read: ${file}`);
  }

  let list;
  try {
    list = JSON.parse(text);
  } catch {
    // The parser's message quotes the file, which may be the wrong one
    // and hold a secret, so it is left out.
    throw new Error(`GALLERY_INDEX_PATH is not valid JSON: ${file}`);
  }

  if (!Array.isArray(list)) {
    throw new Error(`GALLERY_INDEX_PATH is not an array: ${file}`);
  }

  list.forEach(checkEntry);
  return list;
}
