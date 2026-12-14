/*
 * Mount the content checkout inside the input directory and map its
 * pages to URLs without the mount prefix.
 * Author: Marcus Grant
 * Created: 2026-12-13
 * License: AGPL-3.0-or-later
 */

import fs from 'node:fs';
import path from 'node:path';

/** Mount directory name, relative to the input directory. */
export const MOUNT_DIR = 'content';

/**
 * Makes mount a symbolic link to the absolute path of target.
 * A link already pointing at target is left alone.
 * A link pointing elsewhere, or at nothing, is replaced.
 * Anything else at mount is refused and never removed.
 * @param {string} target Directory the link points at.
 * Relative paths resolve against process.cwd().
 * @param {string} mount Path of the link.
 * Relative paths resolve against process.cwd().
 * @returns {void}
 * @throws {Error} Naming both paths when target is mount or contains it,
 * or naming mount when something other than a link is there.
 */
export function mountContent(target, mount) {
  const absTarget = path.resolve(target);
  const absMount = path.resolve(mount);
  const fromTarget = path.relative(absTarget, absMount);

  if (
    fromTarget === '' ||
    (fromTarget.split(path.sep)[0] !== '..' && !path.isAbsolute(fromTarget))
  ) {
    throw new Error(
      `Content target ${absTarget} is or contains the mount ${absMount}`,
    );
  }

  const stat = fs.lstatSync(absMount, { throwIfNoEntry: false });

  if (stat && !stat.isSymbolicLink()) {
    throw new Error(
      `Refusing to replace ${absMount}: it is not a symbolic link`,
    );
  }

  if (stat) {
    const current = path.resolve(
      path.dirname(absMount),
      fs.readlinkSync(absMount),
    );
    if (current === absTarget) {
      return;
    }
    fs.unlinkSync(absMount);
  }

  fs.symlinkSync(absTarget, absMount, 'dir');
}

/**
 * @typedef {object} PermalinkData
 * @property {{ filePathStem: string }} page Eleventy page data.
 */

/**
 * Returns the output path of a page under the mount, with the mount
 * prefix removed.
 * A stem ending in /index maps to its folder's index.html.
 * Any other stem maps to stem/index.html.
 * @param {PermalinkData} data Eleventy data for the page.
 * @returns {string | undefined} The output path, or undefined for a page
 * outside the mount so Eleventy applies its default.
 */
export function contentPermalink(data) {
  const prefix = `/${MOUNT_DIR}/`;
  const stem = data.page.filePathStem;

  if (!stem.startsWith(prefix)) {
    return undefined;
  }

  const rel = stem.slice(prefix.length - 1);
  const dir = rel.endsWith('/index') ? rel.slice(0, -'index'.length) : `${rel}/`;
  return `${dir}index.html`;
}
