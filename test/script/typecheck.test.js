/*
 * Tests for the strict type check in the quality gate: that it runs,
 * which files it covers, and which files are exempt.
 * Author: Marcus Grant
 * Created: 2026-12-24
 * License: AGPL-3.0-or-later
 */

import { describe, it, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

import { JUSTFILE, run } from '../helper/repo.js';

const project = path.dirname(JUSTFILE);

/**
 * The files that turn type checking off, because they call Eleventy,
 * which ships no type declarations.
 * Adding one is the maintainer's decision.
 */
const EXEMPT = [
  'eleventy.config.js',
  'test/config/build.test.js',
  'test/helper/site.js',
];

/** A module with a type error that the linter accepts. */
const TYPE_ERROR = "export default Math.max('one');\n";

/**
 * Reads the commands a recipe would run, through a dry run.
 * @param {string} recipe Name of the recipe.
 * @returns {string[]} The commands, which just prints to standard error.
 */
function commands(recipe) {
  const result = run(project, ['just', '--dry-run', recipe]);
  assert.equal(result.status, 0, result.stderr);
  return result.stderr.trim().split('\n');
}

/**
 * Lists the JavaScript files under a directory, recursively.
 * Skips installed packages, build output and hidden directories.
 * Links are not followed, so the linked content checkout is skipped.
 * @param {string} dir Directory to search.
 * @returns {string[]} Paths relative to the project.
 */
function scriptFiles(dir) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      const skip = /^(?:node_modules|_site|\..*)$/.test(entry.name);
      return skip ? [] : scriptFiles(full);
    }
    const script = entry.isFile() && /\.(?:js|mjs|cjs|jsx)$/.test(entry.name);
    return script ? [path.relative(project, full)] : [];
  });
}

describe('just check', () => {
  it('runs the type check between lint and the tests', () => {
    assert.deepEqual(
      commands('check'),
      ['just lint', 'just typecheck', 'just test'],
    );
    assert.deepEqual(
      commands('typecheck'),
      ['npx tsc -p jsconfig.json --noEmit'],
    );
  });
});

describe('type check coverage', () => {
  /** @type {string} */
  let root;
  /** @type {string} */
  let site;

  // A tree with the project's real gate, but none of its source files.
  beforeEach(() => {
    root = fs.mkdtempSync(path.join(os.tmpdir(), 'typecheck-'));
    site = path.join(root, 'site');
    fs.mkdirSync(path.join(site, 'src'), { recursive: true });
    for (const file of [
      'eslint.config.js',
      'jsconfig.json',
      'justfile',
      'package.json',
    ]) {
      fs.copyFileSync(path.join(project, file), path.join(site, file));
    }
    fs.symlinkSync(
      path.join(project, 'node_modules'),
      path.join(site, 'node_modules'),
      'dir',
    );
  });

  afterEach(() => {
    fs.rmSync(root, { recursive: true, force: true });
  });

  it('fails the gate on a type error in a new, unlisted file', () => {
    fs.writeFileSync(path.join(site, 'new.js'), TYPE_ERROR);
    const result = run(site, ['just', 'check']);

    assert.notEqual(result.status, 0);
    assert.match(result.stdout, /^new\.js\(1,\d+\): error TS\d+/m);
  });

  it('skips the content checkout linked at src/content', () => {
    const content = path.join(root, 'content');
    fs.mkdirSync(content);
    fs.writeFileSync(path.join(content, 'linked.js'), TYPE_ERROR);
    fs.symlinkSync(content, path.join(site, 'src/content'), 'dir');
    fs.writeFileSync(path.join(site, 'src/own.js'), TYPE_ERROR);
    const result = run(site, ['just', 'typecheck']);

    // The error in src/own.js shows that the check ran over src/.
    assert.match(result.stdout, /^src\/own\.js\(1,\d+\): error TS\d+/m);
    assert.doesNotMatch(result.stdout, /linked\.js/);
  });
});

describe('type check exemptions', () => {
  it('has only the listed files turn checking off, below their header', () => {
    const files = scriptFiles(project);

    // The group keeps this pattern from matching its own source.
    const found = files.filter((file) => {
      const text = fs.readFileSync(path.join(project, file), 'utf8');
      return /@ts-(?:nocheck|ignore|expect-error)/.test(text);
    });
    assert.deepEqual(found.sort(), EXEMPT);

    for (const file of EXEMPT) {
      const text = fs.readFileSync(path.join(project, file), 'utf8');
      const comment = /^\/\*(?:(?!\*\/)[^])*\*\/\n\n\/\/ @ts-(?:nocheck)\n/;
      assert.match(text, comment, `${file} lacks its exemption comment`);
    }
  });
});
