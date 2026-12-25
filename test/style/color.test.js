/*
 * Keeps color values in the color stylesheet: tests of the finder, and
 * a scan of the renderer's other stylesheets with it.
 * Author: Marcus Grant
 * Created: 2026-12-25
 * License: AGPL-3.0-or-later
 */

import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { findColors } from '../helper/color.js';

const dir = fileURLToPath(new URL('../../src/css/', import.meta.url));

/** The one stylesheet that may hold color values. */
const COLOR_SHEET = '10-color.css';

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

describe('findColors', () => {
  const rejected = {
    'a short hex color': ['a { color: #fff; }', ['#fff']],
    'a long hex color': ['a { color: #F8F2E0 }', ['#F8F2E0']],
    'color functions': [
      'a { color: rgb(0 0 0); background: hsl(0 0% 0%); }',
      ['rgb(', 'hsl('],
    ],
    'a mix of two tokens': [
      'a { color: color-mix(in srgb, var(--a), var(--b)); }',
      ['color-mix('],
    ],
    'a named color': ['a { color: White; }', ['White']],
    'a named color in a shorthand': [
      'a { border: 1px solid rebeccapurple; }',
      ['rebeccapurple'],
    ],
    'a custom property value': [':root { --x: black; }', ['black']],
    'a value inside a media query': [
      '@media (width > 1px) { a { color: red; } }',
      ['red'],
    ],
    'a fallback in var()': ['a { color: var(--x, tan); }', ['tan']],
  };

  for (const [what, [css, found]] of Object.entries(rejected)) {
    it(`finds ${what}`, () => {
      assert.deepEqual(findColors(String(css)), found);
    });
  }

  const allowed = {
    'the three allowed keywords':
      'a { color: inherit; fill: currentColor; background: transparent; }',
    'a property named with a color': 'a { white-space: nowrap; }',
    'selectors that look like colors': '#add, .red:hover { display: none; }',
    'a variable named with a color': 'a { color: var(--color-red); }',
    'comments and strings':
      '/* white #fff */ a::before { content: "red #000"; }',
    'a URL': 'a { background: url(/img/white.png#fff); }',
    'a function named like a color': 'a { rotate: atan(1); width: tan(1); }',
  };

  for (const [what, css] of Object.entries(allowed)) {
    it(`passes ${what}`, () => {
      assert.deepEqual(findColors(css), []);
    });
  }
});

describe('stylesheets other than the color stylesheet', () => {
  it('hold no color value', () => {
    const sheets = otherSheets();

    assert.ok(sheets.some(({ name }) => name === '20-base.css'));
    for (const { name, text } of sheets) {
      assert.deepEqual(findColors(text), [], name);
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
