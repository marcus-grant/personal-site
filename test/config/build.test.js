/*
 * Build tests for the Eleventy config against fixture directories.
 * Author: Marcus Grant
 * Created: 2026-12-09
 * License: AGPL-3.0-or-later
 */

import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import Eleventy from '@11ty/eleventy';

import { configure } from '../../eleventy.config.js';

const fixture = path.resolve('test/fixture');
const options = {
  contentPath: path.join(fixture, 'content'),
  includes: path.join(fixture, 'renderer/_include'),
  layouts: path.join(fixture, 'renderer/_layout'),
  data: path.join(fixture, 'renderer/_data'),
  asset: path.join(fixture, 'renderer/asset'),
};

let out;

function listFiles(dir) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const full = path.join(dir, e.name);
    return e.isDirectory() ? listFiles(full) : [full];
  });
}

function read(file) {
  return fs.readFileSync(path.join(out, file), 'utf8');
}

before(async () => {
  out = fs.mkdtempSync(path.join(os.tmpdir(), 'build-'));

  const elev = new Eleventy(options.contentPath, out, {
    quietMode: true,
    configPath: false,
    config(eleventyConfig) {
      configure(eleventyConfig, options);
      eleventyConfig.setOutputDirectory(out);

      eleventyConfig.addTemplate('probe-data.njk', '{{ site.title }}');
      eleventyConfig.addTemplate(
        'probe-include.njk',
        '{% include "probe.njk" %}',
      );
      eleventyConfig.addTemplate('probe-layout.njk', 'body', {
        layout: 'probe.njk',
      });
    },
  });
  await elev.write();
});

after(() => {
  fs.rmSync(out, { recursive: true, force: true });
});

describe('build from the content directory', () => {
  it('writes the fixture article to its URL path', () => {
    const file = 'article/2026/fixture-post/index.html';
    assert.ok(fs.existsSync(path.join(out, file)));
  });

  it('ignores non-content files at the content root', () => {
    assert.ok(fs.existsSync(path.join(out, 'article/2026/fixture-post')));
    assert.ok(!fs.existsSync(path.join(out, 'README/index.html')));
    assert.ok(!fs.existsSync(path.join(out, 'doc/notes/index.html')));

    for (const file of listFiles(out)) {
      const text = fs.readFileSync(file, 'utf8');
      assert.ok(!text.includes('CONTENT-README'), file);
      assert.ok(!text.includes('CONTENT-DOC'), file);
    }
  });

  it('copies the asset directory to /asset/', () => {
    assert.equal(read('asset/probe.txt'), 'ASSET-OK');
  });
});

describe('real config file', () => {
  let html;
  let priorPath;

  before(async () => {
    priorPath = process.env.CONTENT_PATH;
    process.env.CONTENT_PATH = options.contentPath;

    try {
      const elev = new Eleventy(options.contentPath, undefined, {
        quietMode: true,
        configPath: path.resolve('eleventy.config.js'),
      });
      const results = await elev.toJSON();
      const article = results.find((r) =>
        r.outputPath.endsWith('article/2026/fixture-post/index.html'),
      );
      html = article.content;
    } finally {
      if (priorPath === undefined) {
        delete process.env.CONTENT_PATH;
      } else {
        process.env.CONTENT_PATH = priorPath;
      }
    }
  });

  // Eleventy's JS API ignores the object returned from a config
  // callback, so this setting can only be tested through the file.
  it('does not template markdown, via the real config file', () => {
    assert.ok(html.includes('{{ site.title }}'));
  });
});

describe('undocumented: renderer dirs outside the input via ../', () => {
  it('reaches the data directory outside the input', () => {
    assert.equal(read('probe-data/index.html'), 'Fixture Site');
  });

  it('reaches the includes directory outside the input', () => {
    assert.equal(read('probe-include/index.html'), 'INCLUDE-OK');
  });

  it('reaches the layouts directory outside the input', () => {
    const html = read('probe-layout/index.html');
    assert.ok(html.includes('LAYOUT-OK'));
  });
});

describe('configure', () => {
  it('throws naming CONTENT_PATH when it is undefined', () => {
    assert.throws(
      () => configure({}, { ...options, contentPath: undefined }),
      (e) => e instanceof Error && e.message.includes('CONTENT_PATH'),
    );
  });
});
