/*
 * Publishes stylesheets under names that carry a code of their contents.
 * Author: Marcus Grant
 * Created: 2026-12-25
 * License: AGPL-3.0-or-later
 */

import path from 'node:path';

import { fileCode } from './b3c32.js';

/** How many characters of a file's code its published name carries. */
const CODE_LENGTH = 8;

/**
 * Returns the name a stylesheet is published under: STEM-CODE.css.
 * The stem is the file's name without .css, or without .min.css.
 * @param {string} file Path of the stylesheet.
 * @returns {string} The published name.
 * @throws {Error} When the file's code cannot be computed.
 */
export function publishedName(file) {
  const stem = path.basename(file).replace(/(\.min)?\.css$/, '');
  return `${stem}-${fileCode(file).slice(0, CODE_LENGTH)}.css`;
}
