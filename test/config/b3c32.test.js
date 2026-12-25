/*
 * Tests for the b3c32 code of a file, and for each way of failing to
 * compute it.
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

/** @type {string} */
let dir;

/**
 * Writes a file in the temporary directory.
 * @param {string} name Name of the file.
 * @param {string} text Contents of the file.
 * @returns {string} Absolute path of the file.
 */
function write(name, text) {
  const file = path.join(dir, name);
  fs.writeFileSync(file, text);
  return file;
}

before(() => {
  dir = fs.mkdtempSync(path.join(os.tmpdir(), 'b3c32-'));
});

after(() => {
  fs.rmSync(dir, { recursive: true, force: true });
});

describe('fileCode', () => {
  it('gives identical contents the same 24-character code', () => {
    const code = fileCode(write('one.css', 'a {}\n'));

    assert.match(code, /^[0-9A-Z]{24}$/);
    assert.equal(fileCode(write('two.css', 'a {}\n')), code);
  });

  it('gives changed contents a different code', () => {
    assert.notEqual(
      fileCode(write('before.css', 'a {}\n')),
      fileCode(write('after.css', 'b {}\n')),
    );
  });

  it('names uv when it is not installed', () => {
    const file = write('present.css', 'a {}\n');
    const command = path.join(dir, 'missing-tool');

    assert.throws(() => fileCode(file, { command }), /\buv\b/);
  });

  it('carries the message of a b3c32sum failure', () => {
    assert.throws(
      () => fileCode(path.join(dir, 'absent.css')),
      /No such file or directory/,
    );
  });

  it('refuses output that is not a 24-character code', () => {
    const command = write('short-code', '#!/bin/sh\necho SHORT\n');
    fs.chmodSync(command, 0o755);

    assert.throws(
      () => fileCode(write('any.css', 'a {}\n'), { command }),
      /not a 24-character code/,
    );
  });
});
