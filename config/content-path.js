/*
 * Resolve CONTENT_PATH into the directories Eleventy needs.
 * Author: Marcus Grant
 * Created: 2026-12-09
 * License: AGPL-3.0-or-later
 */

import fs from 'node:fs';
import path from 'node:path';

/*
 * Returns the absolute input directory and the renderer directories
 * relative to it.
 * Throws an Error naming CONTENT_PATH when it is unset, missing, or not
 * a directory.
 */
export function resolveContentDirs(contentPath, options = {}) {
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

  const rel = (dir) => path.relative(input, path.resolve(cwd, dir));
  return {
    input,
    includes: rel(includes),
    layouts: rel(layouts),
    data: rel(data),
  };
}

export const CONTENT_DIRS = ['article', 'note'];

/*
 * Returns ignore paths, relative to cwd, for every entry at the content
 * root that is not in allow.
 * A file is ignored as its path and a directory as path/**.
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
