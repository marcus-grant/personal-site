/*
 * Eleventy configuration: builds src/ with the content checkout mounted
 * inside it.
 * Author: Marcus Grant
 * Created: 2026-06-09
 * License: AGPL-3.0-or-later
 * Revised: 2026-12-24
 */

// @ts-nocheck

import path from 'node:path';
import {
  CONTENT_DIRS,
  contentIgnores,
  resolveContentPath,
} from './config/content-path.js';
import {
  MOUNT_DIR,
  contentPermalink,
  mountContent,
} from './config/content-mount.js';
import { readGalleryIndex } from './config/gallery-index.js';
import rssPlugin from '@11ty/eleventy-plugin-rss';
import syntaxHighlightPlugin from '@11ty/eleventy-plugin-syntaxhighlight';
import Image from '@11ty/eleventy-img';

// Responsive image shortcode used in templates as
// {% image "./diagram.png", "Alt text" %}
async function imageShortcode(src, alt, sizes = '100vw') {
  if (alt === undefined) {
    throw new Error(`Missing alt text for image: ${src}`);
  }

  const metadata = await Image(src, {
    widths: [320, 640, 960, 1280],
    formats: ['webp', 'jpeg'],
    outputDir: './_site/img/',
    urlPath: '/img/',
  });

  const imageAttributes = {
    alt,
    sizes,
    loading: 'lazy',
    decoding: 'async',
  };

  return Image.generateHTML(metadata, imageAttributes);
}

/**
 * @typedef {object} EleventyReturn
 * @property {string[]} templateFormats Template formats Eleventy processes.
 * @property {string | false} markdownTemplateEngine Markdown template engine.
 * False disables preprocessing of markdown files.
 * @property {string} htmlTemplateEngine Template engine for html files.
 */

/** Eleventy's input directory, relative to the project root. */
const INPUT = 'src';

/**
 * Applies the content, plugin, shortcode, and passthrough settings to an
 * Eleventy configuration.
 * Mounts the content checkout at src/content before Eleventy reads the
 * input, and maps mounted pages to URLs without the mount prefix.
 * @param {object} eleventyConfig The Eleventy configuration object.
 * @param {object} options Locations the build reads from.
 * @param {string | undefined} options.contentPath Path to the content
 * checkout.
 * @param {string | undefined} options.galleryIndexPath Path to the
 * gallery index.
 * @returns {EleventyReturn} The Eleventy return configuration.
 * @throws {Error} Naming CONTENT_PATH when it is unset, missing, or not
 * a directory, naming GALLERY_INDEX_PATH when it does not lead to a
 * valid index, or when the mount cannot be made.
 */
export function configure(eleventyConfig, options) {
  const content = resolveContentPath(options.contentPath);
  // Read before mounting, so a bad index leaves the mount alone.
  const galleryIndex = readGalleryIndex(options.galleryIndexPath);
  const mount = path.resolve(INPUT, MOUNT_DIR);
  mountContent(content, mount);

  eleventyConfig.setInputDirectory(INPUT);
  eleventyConfig.setIncludesDirectory('_include');
  eleventyConfig.setLayoutsDirectory('_layout');
  eleventyConfig.setDataDirectory('_data');
  eleventyConfig.setOutputDirectory('_site');

  // Eleventy reads the root .gitignore by default, which lists the
  // mount, so it would build no content. Every other entry sits outside
  // the input, so Eleventy loses nothing by not reading it.
  eleventyConfig.setUseGitIgnore(false);

  // Ignores resolve against the project root, so they are cwd-relative.
  const ignores = contentIgnores(mount, CONTENT_DIRS, process.cwd());
  for (const ignore of ignores) {
    eleventyConfig.ignores.add(ignore);
  }

  // The asset directory sits inside the input, so a file there with a
  // template extension would also be rendered as a page. Assets are
  // only copied, by the passthrough below.
  eleventyConfig.ignores.add(`${INPUT}/asset/**`);

  // A permalink function in global data: templates with their own
  // permalink outrank it, and it returns undefined outside the mount.
  eleventyConfig.addGlobalData('permalink', () => contentPermalink);

  eleventyConfig.addGlobalData('galleryIndex', galleryIndex);

  // Plugins
  eleventyConfig.addPlugin(rssPlugin);
  eleventyConfig.addPlugin(syntaxHighlightPlugin);

  // Shortcodes
  eleventyConfig.addAsyncShortcode('image', imageShortcode);

  // Passthrough copy, mapped explicitly to /asset/.
  eleventyConfig.addPassthroughCopy({ [`${INPUT}/asset`]: 'asset' });

  return {
    templateFormats: ['njk', 'md', 'html'],
    markdownTemplateEngine: false,
    htmlTemplateEngine: 'njk',
  };
}

/**
 * Eleventy entry point.
 * Configures the build from CONTENT_PATH and GALLERY_INDEX_PATH.
 * @param {object} eleventyConfig The Eleventy configuration object.
 * @returns {EleventyReturn} The Eleventy return configuration.
 * @throws {Error} Naming CONTENT_PATH when it is unset, missing, or not
 * a directory, naming GALLERY_INDEX_PATH when it does not lead to a
 * valid index, or when the mount cannot be made.
 */
export default function (eleventyConfig) {
  return configure(eleventyConfig, {
    contentPath: process.env.CONTENT_PATH,
    galleryIndexPath: process.env.GALLERY_INDEX_PATH,
  });
}
