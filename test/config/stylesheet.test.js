/*
 * Tests for the published names of stylesheets.
 * Author: Marcus Grant
 * Created: 2026-12-25
 * License: AGPL-3.0-or-later
 */

import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

import { fileCode } from '../../config/b3c32.js';
import { publishedName } from '../../config/stylesheet.js';

/** @type {string} */
let dir;

before(() => {
  dir = fs.mkdtempSync(path.join(os.tmpdir(), 'stylesheet-'));
});

after(() => {
  fs.rmSync(dir, { recursive: true, force: true });
});

describe('publishedName', () => {
  const cases = {
    '10-color.css': '10-color',
    'pico.min.css': 'pico',
  };

  for (const [source, stem] of Object.entries(cases)) {
    it(`names ${source} ${stem}-CODE.css, from its contents`, () => {
      const file = path.join(dir, source);
      fs.writeFileSync(file, 'a {}\n');
      const code = fileCode(file).slice(0, 8);

      assert.equal(publishedName(file), `${stem}-${code}.css`);
    });
  }
});
