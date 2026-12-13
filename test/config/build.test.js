/*
 * Build tests for the Eleventy config against fixture directories.
 * Author: Marcus Grant
 * Created: 2026-12-09
 * License: AGPL-3.0-or-later
 * Revised: 2026-12-13
 */

import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import Eleventy from '@11ty/eleventy';

import { configure } from '../../eleventy.config.js';
import { MOUNT_DIR } from '../../config/content-mount.js';

const fixture = path.resolve('test/fixture');
const repoGitignore = path.resolve('.gitignore');
const configPath = path.resolve('eleventy.config.js');
const repoCwd = process.cwd();

/**
 * @typedef {object} Tree
 * @property {string} root Temporary directory holding the tree.
 * @property {string} site Renderer tree, used as the working directory.
 * @property {string} content Content checkout beside the renderer.
 */

/**
 * Builds a renderer tree and a content checkout whose name extends the
 * renderer's, under the OS temp directory.
 * @returns {Tree} The paths of the tree.
 */
function makeTree() {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'build-'));
  const site = path.join(root, 'site');
  const content = path.join(root, 'site-content');

  fs.cpSync(path.join(fixture, 'renderer'), path.join(site, 'src'), {
    recursive: true,
  });
  fs.cpSync(path.join(fixture, 'content'), content, { recursive: true });
  fs.copyFileSync(repoGitignore, path.join(site, '.gitignore'));
  return { root, site, content };
}

/**
 * Lists every file under a directory, recursively.
 * @param {string} dir Directory to list.
 * @returns {string[]} Absolute paths of the files.
 */
function listFiles(dir) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const full = path.join(dir, e.name);
    return e.isDirectory() ? listFiles(full) : [full];
  });
}

describe('content beside a renderer named like it', () => {
  let tree;
  let priorPath;
  let results;

  before(async () => {
    tree = makeTree();
    priorPath = process.env.CONTENT_PATH;
    process.env.CONTENT_PATH = tree.content;
    process.chdir(tree.site);

    const elev = new Eleventy(undefined, undefined, {
      quietMode: true,
      configPath,
      config(eleventyConfig) {
        eleventyConfig.addTemplate('virtual.njk', 'VIRTUAL-OK');
      },
    });
    results = await elev.toJSON();
  });

  after(() => {
    process.chdir(repoCwd);
    if (priorPath === undefined) {
      delete process.env.CONTENT_PATH;
    } else {
      process.env.CONTENT_PATH = priorPath;
    }
    fs.rmSync(tree.root, { recursive: true, force: true });
  });

  it('builds when the content directory extends the renderer name', () => {
    const urls = results.map((r) => r.url);
    assert.ok(urls.includes('/article/2026/fixture-post/'), String(urls));
    assert.ok(urls.includes('/virtual/'), String(urls));
  });

  it('builds with the mount gitignored', () => {
    const ignored = fs
      .readFileSync(path.join(tree.site, '.gitignore'), 'utf8')
      .split('\n');
    assert.ok(ignored.includes(`/src/${MOUNT_DIR}`));

    const urls = results.map((r) => r.url);
    assert.ok(urls.includes('/article/2026/fixture-post/'), String(urls));
  });

  // Eleventy's JS API ignores the object returned from a config
  // callback, so this setting can only be tested through the file.
  it('does not template markdown, via the real config file', () => {
    const article = results.find(
      (r) => r.url === '/article/2026/fixture-post/',
    );
    assert.ok(article.content.includes('{{ site.title }}'));
  });
});

describe('build through configure()', () => {
  let tree;
  let out;
  let mount;

  /**
   * Reads a file from the build output.
   * @param {string} file Path relative to the output directory.
   * @returns {string} The file's text.
   */
  const read = (file) => fs.readFileSync(path.join(out, file), 'utf8');

  before(async () => {
    tree = makeTree();
    out = path.join(tree.root, 'out');
    mount = path.join(tree.site, 'src', MOUNT_DIR);
    process.chdir(tree.site);

    const elev = new Eleventy(undefined, out, {
      quietMode: true,
      configPath: false,
      config(eleventyConfig) {
        configure(eleventyConfig, { contentPath: tree.content });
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
    process.chdir(repoCwd);
    fs.rmSync(tree.root, { recursive: true, force: true });
  });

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

  it('copies assets verbatim and never renders them as pages', () => {
    assert.equal(read('asset/probe.html').trim(), '{{ site.title }}');
    assert.ok(!fs.existsSync(path.join(out, 'asset/probe/index.html')));
  });

  it('puts no mount directory in any output path', () => {
    const files = listFiles(out).map((f) => path.relative(out, f));
    assert.ok(files.length > 0);
    for (const file of files) {
      assert.ok(!file.split(path.sep).includes(MOUNT_DIR), file);
    }
  });

  it('writes a renderer page without a permalink to its default path', () => {
    assert.equal(read('page/index.html').trim(), 'PAGE-OK');
  });

  it('lets a renderer page keep its own permalink', () => {
    assert.equal(read('own-link/index.html').trim(), 'OWN-OK');
    assert.ok(!fs.existsSync(path.join(out, 'own/index.html')));
  });

  describe('renderer directories inside the input', () => {
    it('reads the data directory', () => {
      assert.equal(read('probe-data/index.html'), 'Fixture Site');
    });

    it('reads the includes directory', () => {
      assert.equal(read('probe-include/index.html'), 'INCLUDE-OK');
    });

    it('reads the layouts directory', () => {
      const html = read('probe-layout/index.html');
      assert.ok(html.includes('LAYOUT-OK'));
    });
  });

  describe('CONTENT_PATH errors', () => {
    const cases = {
      unset: () => undefined,
      missing: () => path.join(tree.root, 'missing'),
      'not a directory': () => path.join(tree.content, 'README.md'),
    };

    for (const [name, contentPath] of Object.entries(cases)) {
      it(`fails naming CONTENT_PATH when ${name}, leaving the mount`, () => {
        const linked = fs.readlinkSync(mount);
        assert.throws(
          () => configure({}, { contentPath: contentPath() }),
          (e) => e instanceof Error && e.message.includes('CONTENT_PATH'),
        );
        assert.equal(fs.readlinkSync(mount), linked);
      });
    }
  });
});
