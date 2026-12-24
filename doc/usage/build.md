# Build

The build pipeline takes content from `personal-site-content`, a gallery
index, and the templates from this repo, and renders to static HTML into
`_site/`.
Deploying the output is marcustack's job.

## 11ty configuration

The renderer uses 11ty (Eleventy) for static site generation.

### Templates

Nunjucks templates throughout.
Chosen as the default 11ty templating engine: well-documented, no
coupling to JavaScript, easy to read.

Templates live in `src/_include/` and `src/_layout/`.

- `src/_layout/base.njk` is the layout every page renders through.
  - The head partial, `src/_include/head.njk`, comes first.
  - The body holds three parts, in order.
    - The shared header.
    - The page, in a `<main>`.
    - The shared footer.
- The shared header, footer and gallery list live in `src/_include/shared/`.
  - They also render under Jinja2.
  - See [`../design/architecture.md`](../design/architecture.md).
  - The rules for writing them are in `../CONTRIBUTE.md`.
- Site data lives in `src/_data/site.json`.
  - Title, canonical URL, language and author.
  - The licenses and the source repository link the footer shows.
- The home page is `src/index.njk`, an ordinary template.
- The gallery page is `src/gallery.njk`, written to `/gallery/`.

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
- Gallery index: the file at `GALLERY_INDEX_PATH`, which is required.
  - See [`../design/gallery-index.md`](../design/gallery-index.md).
  - For local use, set it to `test/fixture/gallery/index.json`.
- See [`../design/architecture.md`](../design/architecture.md).
- Output: `_site/`.
  - Static HTML, CSS, assets ready to deploy.
  - Includes the `build-info.json` file (below).

### Requirements

Development needs these tools.

- Node.
  - The required version is declared in `package.json` `engines`.
  - Latest stable.
- git, for the hooks and their tests.
- `just`, the task runner.
  - The pre-commit hook and the tests run it too.
- `python3`, for the commit-msg hook and `script/check-message`.
  - Their tests need it too.
- `uv`, for the Jinja2 side of the shared-partial test.
  - The test runs Jinja2 through `uv run`, pinned to 3.1.6.
  - uv fetches Jinja2 on its first run and caches it.
  - Without uv the test fails with an error naming uv.

## Justfile recipes

The justfile is the single entry point for everything.

```just
default: build

# Activate the tracked git hooks in this clone.
setup:
    git config --local core.hooksPath script/hook

# Build the static site.
build:
    npx @11ty/eleventy

# Run the dev server with live reload, on port 8080 by default.
serve port="8080":
    npx @11ty/eleventy --serve --port={{port}}

# Lint the repository.
lint:
    npx eslint .

# Check the types of every JavaScript file.
typecheck:
    npx tsc -p jsconfig.json --noEmit

# Run the test suite.
test:
    node --test 'test/**/*.test.js'

# Remove build output and the Eleventy cache.
clean:
    rm -rf _site/ .cache/

# Run all verification: lint, then types, then tests.
check:
    just lint
    just typecheck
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

This starts the server with the example gallery index:

```bash
export CONTENT_PATH=../personal-site-content
export GALLERY_INDEX_PATH=test/fixture/gallery/index.json
just serve
```

The gallery index is read once, when the server starts.
Restart the server after editing it.

For renderer edits (templates, CSS, config), 11ty's normal watcher
handles it.

### Viewing the dev server from another device

`../QA.md`, "Visual review", lists when each route is used.

The dev server listens on every network interface.
It has no authentication.
It uses port 8080 unless given another, as in `just serve 9000`.
Several can then run at once, each on a known port.
If the port is taken, it moves to the next free one.

- Never expose it through a public tunnel or a router port-forward.
- From another machine, use an SSH local forward.
  - On the client, run `ssh -L 8080:localhost:8080 <host>`.
  - Then browse `http://localhost:8080` on the client.
  - Test it first from a phone.
  - Some phone SSH clients drop the tunnel when backgrounded.
- A WireGuard network is the planned route for other devices.
  - Dev servers are to listen only on that interface.
  - The current dev server has no option to listen on one interface.
  - Until it does, firewall the port to the WireGuard interface.

## Staging and deploy

marcustack handles staging and deploy.

- It stages content into `CONTENT_PATH` at a pinned ref.
- It writes the gallery index and sets `GALLERY_INDEX_PATH`.
- It runs the build.
- It deploys `_site/` to BunnyCDN.

The renderer has no sync or deploy recipe of its own.
marcustack's stages for this renderer are not built yet.
See [`../design/architecture.md`](../design/architecture.md) for the
marcustack integration.
