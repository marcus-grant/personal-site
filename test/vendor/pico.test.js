/*
 * Tests for the stored copy of Pico CSS.
 * Author: Marcus Grant
 * Created: 2026-12-25
 * License: AGPL-3.0-or-later
 */

import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { fileCode } from '../../config/b3c32.js';

const dir = fileURLToPath(new URL('../../vendor/pico/', import.meta.url));
const stylesheet = path.join(dir, 'pico.min.css');

/**
 * Reads the record kept beside the stored stylesheet.
 * @returns {Record<string, string>} The parsed pico.json.
 */
function record() {
  return JSON.parse(fs.readFileSync(path.join(dir, 'pico.json'), 'utf8'));
}

describe('stored Pico', () => {
  it('records exactly a version and a code', () => {
    assert.deepEqual(Object.keys(record()).sort(), ['code', 'version']);
  });

  it('holds the stylesheet the recorded code names', () => {
    assert.equal(fileCode(stylesheet), record().code);
  });

  it('names the recorded version in its opening comment', () => {
    const text = fs.readFileSync(stylesheet, 'utf8');
    const opening = /^(?:@charset "[^"]*";)?\/\*[^]*?\*\//.exec(text)?.[0];

    assert.ok(opening?.includes(`v${record().version} `), opening);
  });

  it('keeps the licence file beside it', () => {
    assert.ok(fs.existsSync(path.join(dir, 'LICENSE.md')));
  });
});
