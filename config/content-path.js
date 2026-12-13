/*
 * Resolve CONTENT_PATH into the directories Eleventy needs.
 * Author: Marcus Grant
 * Created: 2026-12-09
 * License: AGPL-3.0-or-later
 */

import fs from 'node:fs';
import path from 'node:path';

/**
 * @typedef {object} ContentDirs
 * @property {string} input Absolute input directory.
 * @property {string} includes Includes directory, relative to input.
 * @property {string} layouts Layouts directory, relative to input.
 * @property {string} data Data directory, relative to input.
 */

/**
 * Returns the absolute input directory and the renderer directories
 * relative to it.
 * @param {string | undefined} contentPath Path to the content checkout.
 * @param {object} options Renderer directories and resolution base.
 * @param {string} options.includes Includes directory, relative to cwd.
 * @param {string} options.layouts Layouts directory, relative to cwd.
 * @param {string} options.data Data directory, relative to cwd.
 * @param {string} [options.cwd] Base for relative paths.
 * Defaults to process.cwd().
 * @returns {ContentDirs} The resolved directories.
 * @throws {Error} Naming CONTENT_PATH when it is unset, missing, or not
 * a directory.
 */
export function resolveContentDirs(contentPath, options) {
  const { includes, layouts, data, cwd = process.cwd() } = options;

  if (typeof contentPath !== 'string' || contentPath === '') {
    throw new Error('CONTENT_PATH is not set');
  }

  const input = path.resolve(cwd, contentPath);
  let stat;
  try {
    stat = fs.statSync(input);
  } catch {
    throw new Error(`CONTENT_PATH does not exist: ${input}`);
  }

  if (!stat.isDirectory()) {
    throw new Error(`CONTENT_PATH is not a directory: ${input}`);
  }

  /**
   * Maps a cwd-relative directory to a path relative to the input.
   * @param {string} dir Directory, relative to cwd.
   * @returns {string} The directory, relative to the input directory.
   */
  const rel = (dir) => path.relative(input, path.resolve(cwd, dir));
  return {
    input,
    includes: rel(includes),
    layouts: rel(layouts),
    data: rel(data),
  };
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
