import {
  CONTENT_DIRS,
  contentIgnores,
  resolveContentDirs,
} from "./config/content-path.js";
import rssPlugin from "@11ty/eleventy-plugin-rss";
import syntaxHighlightPlugin from "@11ty/eleventy-plugin-syntaxhighlight";
import Image from "@11ty/eleventy-img";

// Responsive image shortcode used in templates as
// {% image "./diagram.png", "Alt text" %}
async function imageShortcode(src, alt, sizes = "100vw") {
  if (alt === undefined) {
    throw new Error(`Missing alt text for image: ${src}`);
  }

  const metadata = await Image(src, {
    widths: [320, 640, 960, 1280],
    formats: ["webp", "jpeg"],
    outputDir: "./_site/img/",
    urlPath: "/img/",
  });

  const imageAttributes = {
    alt,
    sizes,
    loading: "lazy",
    decoding: "async",
  };

  return Image.generateHTML(metadata, imageAttributes);
}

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
  eleventyConfig.setOutputDirectory("_site");

  // Ignores resolve against the project root, so they are cwd-relative.
  const ignores = contentIgnores(dirs.input, CONTENT_DIRS, process.cwd());
  for (const ignore of ignores) {
    eleventyConfig.ignores.add(ignore);
  }

  // Plugins
  eleventyConfig.addPlugin(rssPlugin);
  eleventyConfig.addPlugin(syntaxHighlightPlugin);

  // Shortcodes
  eleventyConfig.addAsyncShortcode("image", imageShortcode);

  // Passthrough copy, mapped explicitly because the asset directory
  // is outside the input directory.
  eleventyConfig.addPassthroughCopy({ [options.asset]: "asset" });

  return {
    templateFormats: ["njk", "md", "html"],
    markdownTemplateEngine: false,
    htmlTemplateEngine: "njk",
  };
}

export default function (eleventyConfig) {
  return configure(eleventyConfig, {
    contentPath: process.env.CONTENT_PATH,
    includes: "src/_include",
    layouts: "src/_layout",
    data: "src/_data",
    asset: "src/asset",
  });
}
