/*
 * Publishes stylesheets under names that carry a code of their contents.
 * Author: Marcus Grant
 * Created: 2026-12-25
 * License: AGPL-3.0-or-later
 */

import fs from 'node:fs';
import path from 'node:path';

import { fileCode } from './b3c32.js';

/** How many characters of a file's code its published name carries. */
const CODE_LENGTH = 8;

/**
 * @typedef {object} Stylesheet
 * @property {string} file Path of the source file.
 * @property {string} name Name it is published under.
 */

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

/**
 * Lists the stylesheets a page links, in cascade order: the base
 * framework, then every .css file in the renderer's own directory, in
 * the order of the numbers their names start with.
 * @param {string} framework Path of the framework's stylesheet.
 * @param {string} dir Directory of the own stylesheets; may be absent.
 * @returns {string[]} Paths of the stylesheets.
 * @throws {Error} Naming a .css file whose name has no number.
 */
export function listStylesheets(framework, dir) {
  const own = fs.existsSync(dir)
    ? fs.readdirSync(dir).filter((name) => name.endsWith('.css'))
    : [];

  const unnumbered = own.find((name) => !/^\d+-/.test(name));
  if (unnumbered) {
    throw new Error(
      `Stylesheet ${path.join(dir, unnumbered)} has no number: ` +
      'name it NN-NAME.css',
    );
  }
  own.sort((a, b) => parseInt(a, 10) - parseInt(b, 10) || a.localeCompare(b));

  return [framework, ...own.map((name) => path.join(dir, name))];
}

/**
 * Pairs each stylesheet with its published name.
 * @param {string[]} files Paths of the stylesheets.
 * @returns {Stylesheet[]} The pairs, in the order given.
 * @throws {Error} When a file's code cannot be computed.
 */
export function nameStylesheets(files) {
  return files.map((file) => ({ file, name: publishedName(file) }));
}

/**
 * Makes a directory hold exactly the given stylesheets under their
 * published names.
 * Whatever it held before is deleted.
 * @param {Stylesheet[]} stylesheets The stylesheets to publish.
 * @param {string} dir Output directory for stylesheets alone.
 * @returns {void}
 * @throws {Error} When the directory or a file cannot be written.
 */
export function writeStylesheets(stylesheets, dir) {
  fs.rmSync(dir, { recursive: true, force: true });
  fs.mkdirSync(dir, { recursive: true });

  for (const { file, name } of stylesheets) {
    fs.copyFileSync(file, path.join(dir, name));
  }
}
