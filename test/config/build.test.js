/*
 * Build tests for the Eleventy config against fixture directories.
 * Author: Marcus Grant
 * Created: 2026-12-09
 * License: AGPL-3.0-or-later
 * Revised: 2026-12-24
 */

// @ts-nocheck

import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import Eleventy from '@11ty/eleventy';

import { configure } from '../../eleventy.config.js';
import { MOUNT_DIR } from '../../config/content-mount.js';
import { GALLERY_INDEX, makeTree } from '../helper/tree.js';

const fixtureRenderer = path.resolve('test/fixture/renderer');
const configPath = path.resolve('eleventy.config.js');
const repoCwd = process.cwd();
const gallery = JSON.parse(fs.readFileSync(GALLERY_INDEX, 'utf8'));

/**
 * Sets an environment variable, or deletes it when value is undefined.
 * @param {string} name Name of the variable.
 * @param {string | undefined} value The value to set.
 */
function setVariable(name, value) {
  if (value === undefined) {
    delete process.env[name];
  } else {
    process.env[name] = value;
  }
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
  let priorContent;
  let priorGallery;
  let results;

  before(async () => {
    tree = makeTree(fixtureRenderer);
    priorContent = process.env.CONTENT_PATH;
    priorGallery = process.env.GALLERY_INDEX_PATH;
    setVariable('CONTENT_PATH', tree.content);
    setVariable('GALLERY_INDEX_PATH', GALLERY_INDEX);
    process.chdir(tree.site);

    const elev = new Eleventy(undefined, undefined, {
      quietMode: true,
      configPath,
      config(eleventyConfig) {
        eleventyConfig.addTemplate('virtual.njk', 'VIRTUAL-OK');
        eleventyConfig.addTemplate(
          'probe-gallery.njk',
          '{{ galleryIndex | dump | safe }}',
        );
      },
    });
    results = await elev.toJSON();
  });

  after(() => {
    process.chdir(repoCwd);
    setVariable('CONTENT_PATH', priorContent);
    setVariable('GALLERY_INDEX_PATH', priorGallery);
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

  it('reads GALLERY_INDEX_PATH into global data, via the real config file', () => {
    const probe = results.find((r) => r.url === '/probe-gallery/');
    assert.deepEqual(JSON.parse(probe.content || 'null'), gallery);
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
    tree = makeTree(fixtureRenderer);
    out = path.join(tree.root, 'out');
    mount = path.join(tree.site, 'src', MOUNT_DIR);
    process.chdir(tree.site);

    const elev = new Eleventy(undefined, out, {
      quietMode: true,
      configPath: false,
      config(eleventyConfig) {
        configure(eleventyConfig, {
          contentPath: tree.content,
          galleryIndexPath: GALLERY_INDEX,
        });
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
          () => configure({}, {
            contentPath: contentPath(),
            galleryIndexPath: GALLERY_INDEX,
          }),
          (e) => e instanceof Error && e.message.includes('CONTENT_PATH'),
        );
        assert.equal(fs.readlinkSync(mount), linked);
      });
    }
  });
});

// Each case needs a tree without a mount, so that a mount made before
// the index is checked would show.
describe('GALLERY_INDEX_PATH errors', () => {
  let tree;

  before(() => {
    tree = makeTree(fixtureRenderer);
    process.chdir(tree.site);
  });

  after(() => {
    process.chdir(repoCwd);
    fs.rmSync(tree.root, { recursive: true, force: true });
  });

  const cases = {
    unset: () => undefined,
    missing: () => path.join(tree.root, 'missing.json'),
    'not JSON': () => path.join(tree.content, 'README.md'),
  };

  for (const [name, galleryIndexPath] of Object.entries(cases)) {
    it(`fails naming GALLERY_INDEX_PATH when ${name}, mounting nothing`, () => {
      const mount = path.join(tree.site, 'src', MOUNT_DIR);
      fs.rmSync(mount, { force: true });
      assert.throws(
        () => configure({}, {
          contentPath: tree.content,
          galleryIndexPath: galleryIndexPath(),
        }),
        (e) => e instanceof Error && e.message.includes('GALLERY_INDEX_PATH'),
      );
      assert.equal(fs.lstatSync(mount, { throwIfNoEntry: false }), undefined);
    });
  }
});
