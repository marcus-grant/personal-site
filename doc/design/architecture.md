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

- Eleventy's input directory is `src/` in this repo.
  - Includes, layouts, data and assets live inside it.
  - They are `_include`, `_layout`, `_data` and `asset`.
- Each build mounts the content checkout inside the input.
  - `config/content-path.js` resolves `CONTENT_PATH`.
  - The build fails with an error naming `CONTENT_PATH`.
    - It does so when it is unset, empty, missing, or not a directory.
  - `config/content-mount.js` then links it in at `src/content`.
    - The config makes the link, so every way of running Eleventy has it.
    - A link already pointing at the checkout is left alone.
    - A stale or dangling link is replaced.
    - A real file or directory at the mount is refused, never removed.
    - A checkout that is or contains the mount is refused.
  - Everything from the content repo lives under the mount.
  - The link is gitignored and stays in place after a build.
- Eleventy does not read `.gitignore`.
  - Eleventy reads it by default, and it lists the mount.
  - Reading it would drop every content page while reporting success.
  - Every other entry in it sits outside `src/`.
- Only the content types the contract defines are built.
  - They are an allowlist of top-level directories, `CONTENT_DIRS`.
  - It applies to the entries under the mount.
  - Every other file and directory at the content root is ignored.
  - Non-content files are therefore never published by default.
- Output paths come from permalink rules, never from input folders.
  - `contentPermalink` drops the mount prefix from a mounted page.
    - `src/content/article/2026/x/index.md` writes to `/article/2026/x/`.
  - It is registered as global data.
    - A template's own permalink outranks it.
  - Outside the mount it returns nothing, and Eleventy's default applies.
- Content markdown is never run through a template engine.
  - That is `markdownTemplateEngine: false`.
  - The setting lives only in the object `eleventy.config.js` returns.
  - Eleventy's JS API ignores the return value of a config callback.
  - It has no setter for this setting.
  - The test therefore exercises it through the real config file.
- Assets in `src/asset` are copied to `/asset/`.
  - An explicit passthrough mapping does this.
  - The directory is also ignored as templates.
  - A file there with a template extension is copied, never rendered.

#### Why the input root is `src/`

An earlier layout made the content directory at `CONTENT_PATH` the
input.

- Includes, layouts and data were reached from it.
  - The paths were relative `../` paths.
  - Eleventy documents these directories as relative to the input.
  - Reaching outside the input with `../` is undocumented.
  - The build straddled two roots.
- Eleventy 3.1.6 failed under that layout.
  - The error was "entry._pages is not iterable".
  - Nothing was written.
  - Three conditions together triggered it.
    - The content path extended the project path as a string.
    - The working directory was the project directory.
    - Any template was registered with `addTemplate`.
  - A sibling whose name extends the project's meets the first condition.
    - An example is `personal-site-content` beside `personal-site`.
- The input root moved rather than working around the failure.
  - A workaround would depend on directory names.
  - It would also keep depending on undocumented `../` handling.
  - The content is now mounted inside `src/`.
    - Eleventy sees content paths as `./src/content/...`.
  - The failing condition cannot occur.
  - `test/config/build.test.js` builds the old failing layout.
    - It pins that the build succeeds.

#### Known limits

- The mount guard does not follow symbolic links.
  - `mountContent` compares resolved paths.
  - A `CONTENT_PATH` can reach the renderer through another link.
    - Such a path is not refused.
  - The mount then points back into the renderer, a link loop.
  - Refusing that loop is what the guard exists for.
- `contentPermalink` maps a content-root index page to `/`.
  - `src/content/index.md` would write to `/index.html`, the home page.
  - It never builds only because of the allowlist.
    - Root entries outside `CONTENT_DIRS` are ignored.
  - If that ignore changed, content could overwrite the home page.

#### Findings for later work

- Renderer-owned pages are ordinary templates in `src/`.
  - Feeds and the home page are examples.
  - They are not in the content repo.
- The renderer assigns layouts from computed data keyed on the input path.
  - Content carries no layout field.
  - Content input paths start with `./src/content/`.
- Tags set through computed data do not create collections.
  - Use `addCollection` with a glob.
- Ignore paths and collection globs resolve against the project root.
  - They do not resolve against the input directory.
  - An input-relative path silently matches nothing.
  - Content entries are therefore matched as `src/content/...` paths.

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
