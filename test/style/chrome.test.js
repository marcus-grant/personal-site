/*
 * Keeps the header and footer stylesheet movable to a shared theme: it
 * may read only variables that travel with it.
 * Author: Marcus Grant
 * Created: 2026-12-25
 * License: AGPL-3.0-or-later
 */

import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';

const sheet = fileURLToPath(
  new URL('../../src/css/30-chrome.css', import.meta.url),
);

describe('header and footer stylesheet', () => {
  it('reads only color roles, Pico variables and its own', () => {
    const css = fs.readFileSync(sheet, 'utf8')
      .replace(/\/\*[^]*?\*\//g, ' ');
    const own = new Set(
      [...css.matchAll(/(--[\w-]+)\s*:/g)].map((match) => match[1]),
    );
    const foreign = [...css.matchAll(/var\(\s*(--[\w-]+)/g)]
      .map((match) => match[1])
      .filter((name) => !/^--(color|pico)-/.test(name) && !own.has(name));

    assert.deepEqual(foreign, []);
  });
});
