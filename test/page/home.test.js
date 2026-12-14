/*
 * Structural tests for the home page built on the base layout.
 * Author: Marcus Grant
 * Created: 2026-12-13
 * License: AGPL-3.0-or-later
 * Revised: 2026-12-14
 */

import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import Eleventy from '@11ty/eleventy';
import { parseHTML } from 'linkedom';

import { configure } from '../../eleventy.config.js';
import { MOUNT_DIR } from '../../config/content-mount.js';
import { makeTree } from '../helper/tree.js';

const repoSrc = path.resolve('src');
const site = JSON.parse(
  fs.readFileSync(path.join(repoSrc, '_data/site.json'), 'utf8'),
);
const repoCwd = process.cwd();

let tree;
let out;
let results;
let html;
let document;

// configure() mounts the content at src/content under the working
// directory, so the build runs in a temp copy of src/, never the repo.
before(async () => {
  tree = makeTree(repoSrc);
  out = path.join(tree.root, 'out');
  process.chdir(tree.site);

  const elev = new Eleventy(undefined, out, {
    quietMode: true,
    configPath: false,
    config(eleventyConfig) {
      configure(eleventyConfig, { contentPath: tree.content });
      eleventyConfig.setOutputDirectory(out);
    },
  });
  results = await elev.write();

  html = fs.readFileSync(path.join(out, 'index.html'), 'utf8');
  ({ document } = parseHTML(html));
});

after(() => {
  process.chdir(repoCwd);
  if (tree) {
    fs.rmSync(tree.root, { recursive: true, force: true });
  }
});

describe('home page', () => {
  it('shows the site title in the body', () => {
    assert.ok(document.body.textContent.includes(site.title));
  });

  it('is untouched by the content permalink rule: it writes to index.html at the output root', () => {
    assert.ok(fs.existsSync(path.join(out, 'index.html')));
    assert.ok(!fs.existsSync(path.join(out, 'index/index.html')));
    assert.ok(!fs.existsSync(path.join(out, MOUNT_DIR)));

    const urls = results.flat().map((r) => r.url);
    assert.ok(urls.includes('/'), String(urls));
  });
});

describe('base layout', () => {
  it('opens with a doctype, after any leading whitespace', () => {
    assert.ok(html.trimStart().startsWith('<!DOCTYPE html>'));
  });

  it('sets the html lang from the site language', () => {
    assert.equal(document.documentElement.getAttribute('lang'), site.language);
  });

  it('declares a UTF-8 charset as the first child of the head', () => {
    const first = document.head.firstElementChild;
    assert.equal(first?.tagName, 'META');
    assert.equal(first?.getAttribute('charset')?.toLowerCase(), 'utf-8');
  });

  it('sets the standard viewport', () => {
    const viewport = document.querySelector('meta[name="viewport"]');
    assert.equal(
      viewport?.getAttribute('content'),
      'width=device-width, initial-scale=1',
    );
  });

  it('has exactly one title, the site title', () => {
    const titles = document.querySelectorAll('title');
    assert.equal(titles.length, 1);
    assert.equal(titles[0].textContent, site.title);
  });
});
