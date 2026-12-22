/*
 * Tests for the Jinja2 runner used by the shared-partial conformance
 * test.
 * Author: Marcus Grant
 * Created: 2026-12-22
 * License: AGPL-3.0-or-later
 */

import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

import { renderJinja } from './jinja.js';

/** @type {string} */
let dir;

before(() => {
  dir = fs.mkdtempSync(path.join(os.tmpdir(), 'jinja-'));
  fs.writeFileSync(path.join(dir, 'value.html'), '<p>{{ value }}</p>\n');
});

after(() => {
  fs.rmSync(dir, { recursive: true, force: true });
});

describe('renderJinja', () => {
  it('renders a context value into the template', () => {
    const out = renderJinja(dir, 'value.html', { value: 'hello' });
    assert.equal(out, '<p>hello</p>\n');
  });

  it('escapes & and < with autoescape on', () => {
    const out = renderJinja(dir, 'value.html', { value: 'a & <b>' });
    assert.equal(out, '<p>a &amp; &lt;b&gt;</p>\n');
  });

  it('keeps the template\'s final newline', () => {
    const out = renderJinja(dir, 'value.html', { value: 'x' });
    assert.ok(out.endsWith('</p>\n'), JSON.stringify(out));
  });

  it('renders with the working directory changed to the OS temp directory', () => {
    const cwd = process.cwd();
    process.chdir(os.tmpdir());
    try {
      const out = renderJinja(dir, 'value.html', { value: 'moved' });
      assert.equal(out, '<p>moved</p>\n');
    } finally {
      process.chdir(cwd);
    }
  });

  it('throws with the Python error text for a missing template', () => {
    assert.throws(
      () => renderJinja(dir, 'absent.html', {}),
      /TemplateNotFound/,
    );
  });

  it('fails, naming uv, when the command is not found', () => {
    assert.throws(
      () => renderJinja(dir, 'value.html', {}, {
        command: 'personal-site-missing-command',
      }),
      /\buv\b/,
    );
  });
});
