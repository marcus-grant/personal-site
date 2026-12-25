/*
 * Keeps color values in the color stylesheet: a scan of the renderer's
 * other stylesheets.
 * Author: Marcus Grant
 * Created: 2026-12-25
 * License: AGPL-3.0-or-later
 */

import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const dir = fileURLToPath(new URL('../../src/css/', import.meta.url));

/** The one stylesheet that may hold color values. */
const COLOR_SHEET = '10-color.css';

/** A hex color, rgb() or hsl(), or white or black in a declaration. */
const COLOR =
  /#[0-9a-f]{3,8}\b|\b(?:rgb|hsl)a?\(|:[^;{}]*\b(?:white|black)\b/i;

/**
 * Reads every stylesheet of the renderer's own but the color stylesheet.
 * @returns {{ name: string, text: string }[]} The stylesheets.
 */
function otherSheets() {
  return fs.readdirSync(dir)
    .filter((name) => name.endsWith('.css') && name !== COLOR_SHEET)
    .map((name) => ({
      name,
      text: fs.readFileSync(path.join(dir, name), 'utf8'),
    }));
}

describe('stylesheets other than the color stylesheet', () => {
  it('hold no color value', () => {
    const sheets = otherSheets();

    assert.ok(sheets.some(({ name }) => name === '20-base.css'));
    for (const { name, text } of sheets) {
      assert.doesNotMatch(text.replace(/\/\*[^]*?\*\//g, ''), COLOR, name);
    }
  });

  it('name no palette color', () => {
    const sheets = otherSheets();

    assert.ok(sheets.some(({ name }) => name === '20-base.css'));
    for (const { name, text } of sheets) {
      assert.doesNotMatch(text, /--gruvbox-/, name);
    }
  });
});
