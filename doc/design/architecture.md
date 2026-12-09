# Architecture

The personal-site renderer is one of two repos that together produce the
deployed site at <https://marcusgrant.se>.
This document covers the structural shape: the two-repo split, the build
provenance model, and how marcustack drives it.

## Two-repo split

Content and rendering live in separate repos.

- `personal-site` (this repo)
  - 11ty config, templates, build scripts, CSS.
  - The renderer.
- `personal-site-content`
  - Markdown articles, notes, colocated assets.
  - The content.

### Rationale

Content and renderer have different life-cycles.
Content evolves continuously as posts are written, edited, and tagged.
The renderer changes much less often and on its own schedule.
Versioning, change frequency, and the right backup strategy all differ
between the two.

Keeping them separate makes the renderer-neutrality of the content
structural rather than conventional.
A future Hugo or Zola renderer can consume the same content without the
content repo changing.
The content survives the renderer.

This is the same pattern used by `zk-notes` in the ecosystem.

### CONTENT_PATH mechanism

The renderer reads content from a configurable path, exposed as the
`CONTENT_PATH` environment variable.

- Local development:
  - Set `CONTENT_PATH` to a sibling checkout of the content repo.
- Production:
  - A marcustack stage updates a git checkout of the content repo.
  - It runs before the build.
  - It then passes the checkout's path to the renderer.

#### How the renderer reads content

- Eleventy's input directory is the content directory at `CONTENT_PATH`.
  - `config/content-path.js` resolves it.
  - The build fails with an error naming `CONTENT_PATH`.
    - It does so when it is unset, empty, missing, or not a directory.
- Includes, layouts and data stay in this repo.
  - They are reached from the input by relative `../` paths.
  - Eleventy's documentation says these must sit inside the input.
  - Eleventy 3 handles `../` paths, but that is undocumented.
  - `test/config/build.test.js` pins it.
  - An Eleventy upgrade that drops it fails the suite.
- Only the content types the contract defines are built.
  - They are an allowlist of top-level directories, `CONTENT_DIRS`.
  - Every other file and directory at the content root is ignored.
  - Non-content files are therefore never published by default.
- Content markdown is never run through a template engine.
  - That is `markdownTemplateEngine: false`.
  - The setting lives only in the object `eleventy.config.js` returns.
  - Eleventy's JS API ignores the return value of a config callback.
  - It has no setter for this setting.
  - The test therefore exercises it through the real config file.
- Assets in `src/asset` are copied to `/asset/`.
  - An explicit passthrough mapping does this.
  - A project-relative path now sits outside the input.

#### Findings for later work

- Renderer-owned pages are Eleventy virtual templates.
  - Feeds and the home page are examples; they are not in the content repo.
  - They are added with `addTemplate`.
  - A virtual template's body must include a file from the includes dir.
  - `--serve` does not rebuild a body read from disk at config time.
- The renderer assigns layouts from computed data keyed on the input path.
  - Content carries no layout field.
- Tags set through computed data do not create collections.
  - Use `addCollection` with a glob.
- Ignore paths and collection globs resolve against the project root.
  - They do not resolve against the input directory.
  - An input-relative path silently matches nothing.

## Three-input build provenance

Every deployed build of the site is a function of three inputs.

1. Content ref: the git commit of `personal-site-content` the build read.
2. Renderer ref: the git commit of this repo the build ran from.
3. Theme version: the pinned version of the shared CSS theme.

Until the theme repo exists, the theme version slot is recorded as
`inline` to indicate the in-repo CSS was used instead of a fetched theme.

### Build metadata

Each build writes a `build-info.json` file into the build output.

Shape:

```json
{
  "renderer_ref": "def456...",
  "theme_version": "inline",
  "built_at": "2026-04-29T14:30Z"
}
```

The content commit is owned by the marcustack stage that updates the
checkout.
The renderer records only its own commit.
This file tells marcustack which renderer produced a build.
Which content was live on a date comes from marcustack's own record of
the content commit.

## marcustack integration

[marcustack](https://github.com/marcus-grant/marcustack) is the
ecosystem's orchestrator.

- It stages content into `CONTENT_PATH`.
- It runs this renderer's build.
- It deploys to BunnyCDN.
- It pins the three refs (content, renderer, theme).

The renderer neither fetches content nor deploys.
marcustack's stages for this renderer are not built yet.
