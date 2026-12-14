# Build

The build pipeline takes content from `personal-site-content` and the
templates from this repo, and renders to static HTML into `_site/`.
Deploying the output is marcustack's job.

## 11ty configuration

The renderer uses 11ty (Eleventy) for static site generation.

### Templates

Nunjucks templates throughout.
Chosen as the default 11ty templating engine: well-documented, no
coupling to JavaScript, easy to read.

Templates live in `src/_include/` and `src/_layout/`.
Microformats markup is hand-rolled in the templates rather than driven
by a plugin.
See [`../design/indieweb.md`](../design/indieweb.md) for the microformats
contract.

### Plugins

Minimal plugin set.

- `@11ty/eleventy-plugin-rss`
  - Feed generation.
  - Used for the canonical feeds at:
    - `/feed.xml`
    - `/article/feed.xml`
    - `/note/feed.xml`
- `@11ty/eleventy-plugin-syntaxhighlight`
  - Syntax highlighting in article code blocks.
- `@11ty/eleventy-img`
  - Responsive image handling for article-bundled images.

### Input and output

- Input: `src/` in this repo.
  - Templates, includes, data files and assets live in it.
- Content: the checkout at `CONTENT_PATH`, which is required.
  - Each build links it in at `src/content`.
  - The link is gitignored, and a build leaves it in place.
  - Only the content directories the contract defines are built.
- See [`../design/architecture.md`](../design/architecture.md).
- Output: `_site/`.
  - Static HTML, CSS, assets ready to deploy.
  - Includes the `build-info.json` file (below).

### Node version

The required Node version is declared in `package.json` `engines`.
Latest stable.

## Justfile recipes

The justfile is the single entry point for everything.

```just
default: build

# Build the static site.
build:
    npx @11ty/eleventy

# Run the dev server with live reload.
serve:
    npx @11ty/eleventy --serve

# Lint the repository.
lint:
    npx eslint .

# Run the test suite.
test:
    node --test 'test/**/*.test.js'

# Remove build output and the Eleventy cache.
clean:
    rm -rf _site/ .cache/

# Run all verification: lint, then tests.
check:
    just lint
    just test
```

`just` (no argument) runs the default recipe, which is `build`.

## Build-info metadata

Every build writes a `build-info.json` file into the output root.

Shape:

```json
{
  "renderer_ref": "fed654cba321...",
  "theme_version": "inline",
  "built_at": "2026-04-29T14:30Z"
}
```

Field semantics:

- `renderer_ref`
  - Git commit hash of this repo at build time.
  - Computed via `git rev-parse HEAD`.
- `theme_version`
  - Pinned shared theme version, or `inline` if using in-repo CSS.
  - See [`../design/css.md`](../design/css.md).
    - It covers theme consumption details.
- `built_at`
  - ISO 8601 UTC timestamp at minute precision.

The content commit is recorded by marcustack, not in this file.
This file tells marcustack which renderer produced a build.

## Local dev workflow

Typical loop:

1. Edit a file in the content repo or in this repo.
   - Content is edited in its own sibling checkout.
2. The dev server picks up changes via 11ty's file watcher and rebuilds.
3. The browser reloads automatically.

`CONTENT_PATH=../personal-site-content just serve` starts the server.

For renderer edits (templates, CSS, config), 11ty's normal watcher
handles it.

## Staging and deploy

marcustack handles staging and deploy.

- It stages content into `CONTENT_PATH` at a pinned ref.
- It runs the build.
- It deploys `_site/` to BunnyCDN.

The renderer has no sync or deploy recipe of its own.
marcustack's stages for this renderer are not built yet.
See [`../design/architecture.md`](../design/architecture.md) for the
marcustack integration.
