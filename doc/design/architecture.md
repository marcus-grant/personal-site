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
  - Includes, layouts, data, assets and stylesheets live inside it.
  - They are `_include`, `_layout`, `_data`, `asset` and `css`.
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

## Gallery index

The build takes a second input beside the content checkout.
It is a JSON file listing the galleries, named by `GALLERY_INDEX_PATH`.
[`gallery-index.md`](./gallery-index.md) defines it.

- marcustack writes the file, and the renderer only reads it.
- `config/gallery-index.js` validates it before the content is mounted.
- The page is `src/gallery.njk`, written to `/gallery/`.
- Galleries stay on their own host.
  - The page links to them and copies nothing from them.

## Shared partials

The site header, the footer and the gallery list are partials in
`src/_include/shared/`.
They are written to render under Galleria's template engine as well as
this renderer's.

- This renderer renders them with Nunjucks, through Eleventy.
- Galleria renders its pages with Jinja2 3.1.6.

The rules for writing them live in `doc/CONTRIBUTE.md`,
under "Shared partials".

### Why they exist

Galleria and this site will share a header and footer.
Until a convergence pass decides what is shared and how, the markup is
duplicated between the two projects.
These partials keep that decision open.
Whatever the pass decides, the partials already render under both
engines.

Galleria's navbar markup stays duplicated for now.
Galleria adds its own Galleries link to it.

### Where rendering happens

Shared output is rendered where its data lives.

- Output that depends on no page is built once.
- Output that depends on a page is rendered per page.
  - The renderer that owns the page renders it.
  - It renders from the shared template.

A later marcustack stage, run before all renderers, takes on two jobs.

- It builds the shared, page-independent assets.
- It distributes the shared templates.

Where that stage lands in marcustack's sequence is undecided.

### Decisions

- Each partial reads one input object, named after its block.
  - `navbar` holds the title, the home URL, and two lists of links.
    - They are the site links and the breadcrumb trail.
  - `footer` holds the copyright holder, licenses and source link.
  - `gallery` holds the list of galleries.
  - None reads site data directly.
    - The base layout builds the `navbar` and `footer` objects.
      - Titles, licenses and the source link are from `src/_data/site.json`.
      - The site links are written in the layout.
    - The gallery page builds the `gallery` object from the gallery index.
    - Galleria can build them from its own configuration.
- Class names match Galleria's existing navbar block.
  - They are `navbar`, `navbar__inner` and `navbar__title`.
- The header element is `<header>`, not `<nav>`.
  - It will hold more than navigation.
- The site links are a `<nav>` inside the header.
  - It carries its own `aria-label`, different from the breadcrumb's.
  - It renders only when there are links.
  - They link to this site's own pages, so they need no outside data.
- The breadcrumb trail is another `<nav>` inside the header.
  - It carries its own `aria-label`.
  - It renders only when the trail is non-empty.
  - Its crumbs form an ordered list.
  - The last crumb's link is marked `aria-current="page"`.
  - Nothing on this site passes a trail yet.

### Escaping

- Eleventy leaves Nunjucks' default, `autoescape: true`, in place.
  - It passes Nunjucks only `{ dev: true }`.
- Jinja2 escapes nothing by default.
  - Rendering the partials needs `autoescape=True` in its environment.
  - It also needs `keep_trailing_newline=True`.
    - Otherwise Jinja2 drops a template's final newline.
    - Nunjucks keeps it.
- The two escapers differ in one entity.
  - Jinja2 writes a double quote as `&#34;`, Nunjucks as `&quot;`.
  - A browser reads both as the same character.
  - The conformance test rewrites that one entity before comparing.
    - Every other byte must match.

## Three-input build provenance

Every deployed build of the site is a function of three inputs.

1. Content ref: the git commit of `personal-site-content` the build read.
2. Renderer ref: the git commit of this repo the build ran from.
3. Theme: the shared stylesheets the build used.
   - Their names carry their contents, and each site states them.
   - [`css.md`](./css.md) describes this.

Until the theme repo exists, the theme version slot is recorded as
`inline` to indicate the in-repo CSS was used instead of a shared theme.

The gallery index is a further input.
It has no git ref, and `build-info.json` does not record it.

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
- It writes the gallery index and sets `GALLERY_INDEX_PATH`.
- It runs this renderer's build.
- It deploys to BunnyCDN.
- It pins the content and renderer refs.
  - The renderer itself states which theme stylesheets it uses.

The renderer neither fetches content nor deploys.
marcustack's stages for this renderer are not built yet.
