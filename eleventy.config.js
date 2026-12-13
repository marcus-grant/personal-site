import {
  CONTENT_DIRS,
  contentIgnores,
  resolveContentDirs,
} from './config/content-path.js';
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

/**
 * Applies the content, plugin, shortcode, and passthrough settings to an
 * Eleventy configuration.
 * @param {object} eleventyConfig The Eleventy configuration object.
 * @param {object} options Locations the build reads from.
 * @param {string | undefined} options.contentPath Path to the content
 * checkout.
 * @param {string} options.includes Includes directory, relative to cwd.
 * @param {string} options.layouts Layouts directory, relative to cwd.
 * @param {string} options.data Data directory, relative to cwd.
 * @param {string} options.asset Asset directory, relative to cwd.
 * @returns {EleventyReturn} The Eleventy return configuration.
 * @throws {Error} Naming CONTENT_PATH when it is unset, missing, or not
 * a directory.
 */
export function configure(eleventyConfig, options) {
  const dirs = resolveContentDirs(options.contentPath, {
    includes: options.includes,
    layouts: options.layouts,
    data: options.data,
  });

  eleventyConfig.setInputDirectory(dirs.input);
  eleventyConfig.setIncludesDirectory(dirs.includes);
  eleventyConfig.setLayoutsDirectory(dirs.layouts);
  eleventyConfig.setDataDirectory(dirs.data);
  eleventyConfig.setOutputDirectory('_site');

  // Ignores resolve against the project root, so they are cwd-relative.
  const ignores = contentIgnores(dirs.input, CONTENT_DIRS, process.cwd());
  for (const ignore of ignores) {
    eleventyConfig.ignores.add(ignore);
  }

  // Plugins
  eleventyConfig.addPlugin(rssPlugin);
  eleventyConfig.addPlugin(syntaxHighlightPlugin);

  // Shortcodes
  eleventyConfig.addAsyncShortcode('image', imageShortcode);

  // Passthrough copy, mapped explicitly because the asset directory
  // is outside the input directory.
  eleventyConfig.addPassthroughCopy({ [options.asset]: 'asset' });

  return {
    templateFormats: ['njk', 'md', 'html'],
    markdownTemplateEngine: false,
    htmlTemplateEngine: 'njk',
  };
}

/**
 * Eleventy entry point.
 * Configures the build from CONTENT_PATH and the default source layout.
 * @param {object} eleventyConfig The Eleventy configuration object.
 * @returns {EleventyReturn} The Eleventy return configuration.
 * @throws {Error} Naming CONTENT_PATH when it is unset, missing, or not
 * a directory.
 */
export default function (eleventyConfig) {
  return configure(eleventyConfig, {
    contentPath: process.env.CONTENT_PATH,
    includes: 'src/_include',
    layouts: 'src/_layout',
    data: 'src/_data',
    asset: 'src/asset',
  });
}
