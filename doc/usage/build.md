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
    - It links every published stylesheet.
    - It writes the `<title>`: the page's `title`, then the site's.
      - An example is `Galleries - Marcus Grant`.
    - A page without a `title` gets the site's title alone.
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
- The home page's h-card reads `src/_data/identity.json`.
  - [`../design/indieweb.md`](../design/indieweb.md) describes its shape.
- The home page is `src/index.njk`, an ordinary template.
- The gallery page is `src/gallery.njk`, written to `/gallery/`.
- The other pages are markdown files in `src/page/`.
  - "Markdown pages" below describes them.

Microformats markup is hand-rolled in the templates rather than driven
by a plugin.
See [`../design/indieweb.md`](../design/indieweb.md) for the microformats
contract.

### Markdown pages

The renderer's own prose pages, such as `/about/` and `/colophon/`, are
markdown files in `src/page/`.
`/post/` is one too, a placeholder for the listing of posts.

- `src/page/page.11tydata.js` applies to every page in the folder.
  - It sets the layout, `src/_layout/page.njk`.
    - That layout sits inside `base.njk`.
    - It puts the page's `title` above the content, as the `<h1>`.
  - It sets the address `/NAME/`.
    - NAME is the file name without `.md`.
    - The address comes from a function.
    - A template string would be used as it stands.
- A page sets its `title` in its front matter.

To add a page:

1. Write `src/page/NAME.md`.
   - Its front matter holds the header block and the `title`.
   - `../CONTRIBUTE.md`, "File headers", describes the header block.
2. Link to it in the footer, in `src/_layout/base.njk`.
   - What goes in the navbar instead:
     - [`../design/architecture.md`](../design/architecture.md).

Do not write template syntax, such as `{{` or `{%`, in a page.
The real build runs markdown through no template engine.
The test build, `test/helper/site.js`, does not apply that setting.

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
  - Templates, includes, data files, assets and stylesheets live in it.
- Pico CSS: stored in `vendor/pico/`, outside the input.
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
  - `_site/css/` holds the published stylesheets and nothing else.
    - [`../design/css.md`](../design/css.md) says how they are named.

### Requirements

Development needs these tools.
Building the site needs Node and uv.

- Node.
  - The required version is declared in `package.json` `engines`.
  - Latest stable.
- git, for the hooks, the tests, and the commit in the footer.
  - The build works without it.
- `just`, the task runner.
  - The pre-commit hook and the tests run it too.
- `python3`, for the commit-msg hook and `script/check-message`.
  - Their tests need it too.
- `uv`, for the build and the tests.
  - The build names each stylesheet with `b3c32sum`, run through
    `uv tool run` and pinned to b3c32 0.0.4.
    - The first build on a machine downloads b3c32, so it needs network
      access.
    - uv caches it for later builds.
    - Without uv the build fails with an error naming uv.
  - The shared-partial test runs Jinja2 through `uv run`, pinned to
    3.1.6.
    - uv fetches Jinja2 on its first run and caches it.
    - Without uv that test fails with an error naming uv.
- `tar`, for `just vendor-pico` only.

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

# Store a release of Pico CSS in vendor/pico. Needs network access.
vendor-pico version:
    node script/vendor-pico.js '{{version}}'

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

### Storing a release of Pico

`just vendor-pico VERSION` stores a release of Pico CSS, as in
`just vendor-pico 2.1.1`.

- It downloads `@picocss/pico` from registry.npmjs.org.
- It checks the download against the registry's integrity value.
- It stores `pico.min.css` and `LICENSE.md` in `vendor/pico/`, unmodified.
- It records the version and the stylesheet's code in `pico.json`.
- A failed step leaves the stored files as they were.

The build and the tests never run it and never download Pico.
`test/page/stylesheet.test.js` pins Pico's published name, so a new
version changes that test too.

## Source link in the footer

The footer's source link shows which commit of this repository built the
page, and opens the repository at that commit.

- Its text is `Source (1a2b3c4)`, with the first 7 characters of the hash.
- Its address is the repository's, then `/tree/`, then the full hash.
  - The repository's address and the word `Source` are in
    `src/_data/site.json`.

The link is the plain word `Source`, opening the repository itself, when
the commit is not known.

- git is not installed.
- git exits with an error.
  - The folder is not in a repository.
  - The repository has no commit.
  - The repository belongs to another user.
- The folder the build runs in is not the top folder of its repository.
  - git would answer with the commit of the repository around it.

That never fails the build.
It prints one line saying that the footer shows no commit, and why.

The commit is read once, when the build starts.

- A running dev server keeps it until restarted.
- Uncommitted changes are built, but the link does not show them.
- The link to a commit that has not been pushed does not open on GitHub
  until it is.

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
Adding or editing a stylesheet rebuilds the pages with its new name.
Deleting one alone does not rebuild; the next change does.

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
