/*
 * Resolve CONTENT_PATH and the content entries Eleventy ignores.
 * Author: Marcus Grant
 * Created: 2026-12-09
 * License: AGPL-3.0-or-later
 * Revised: 2026-12-13
 */

import fs from 'node:fs';
import path from 'node:path';

/**
 * Returns the absolute path of the content checkout.
 * @param {string | undefined} contentPath Path to the content checkout.
 * @param {string} [cwd] Base for a relative path.
 * Defaults to process.cwd().
 * @returns {string} The absolute content directory.
 * @throws {Error} Naming CONTENT_PATH when it is unset, missing, or not
 * a directory.
 */
export function resolveContentPath(contentPath, cwd = process.cwd()) {
  if (typeof contentPath !== 'string' || contentPath === '') {
    throw new Error('CONTENT_PATH is not set');
  }

  const dir = path.resolve(cwd, contentPath);
  let stat;
  try {
    stat = fs.statSync(dir);
  } catch {
    throw new Error(`CONTENT_PATH does not exist: ${dir}`);
  }

  if (!stat.isDirectory()) {
    throw new Error(`CONTENT_PATH is not a directory: ${dir}`);
  }

  return dir;
}

export const CONTENT_DIRS = ['article', 'note'];

/**
 * Returns ignore paths, relative to cwd, for every entry at the content
 * root that is not in allow.
 * A file is ignored as its path and a directory as path/**.
 * @param {string} input Absolute path of the content root.
 * @param {string[]} allow Entry names at the content root to keep.
 * @param {string} [cwd] Base the ignore paths are relative to.
 * Defaults to process.cwd().
 * @returns {string[]} Ignore paths, one per entry not in allow.
 * @throws {Error} When the content root cannot be read.
 */
export function contentIgnores(input, allow, cwd = process.cwd()) {
  const entries = fs.readdirSync(input, { withFileTypes: true });

  return entries
    .filter((entry) => !allow.includes(entry.name))
    .map((entry) => {
      const rel = path.relative(cwd, path.join(input, entry.name));
      return entry.isDirectory() ? `${rel}/**` : rel;
    });
}
