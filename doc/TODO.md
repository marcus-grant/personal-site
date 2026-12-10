# TODO

This is the plan of record, in order.
Each entry is a sketch.
A sketch gives scope, constraints, rulings it needs, and open questions.

When an entry opens, it is planned in full.
The plan takes the shape that [`CONTRIBUTE.md`](./CONTRIBUTE.md) defines.
It is signed off before any code is written.
The closing `Pln:` commit deletes the entry.
It also records plan updates for later entries.

A stipulation in a sketch may conflict with the plan's spirit.
That is raised with the maintainer, not implemented as written.

Completed entries are deleted.
The CHANGELOG is the record.

Features deferred past the MVP are listed in
[`design/brennan-day.md`](./design/brennan-day.md).

## Planned PRs

### chr/lint

- Add a linter to the pre-commit gate.
- The tool and rule set are chosen in planning.
- It lints all existing JavaScript.
- CONTRIBUTE's gate list and build.md's recipe block change with it.
- Some style rules stay review items.
  - An example is blank lines between logical steps.

### ft/base-layout

- Base layout with head, header, and footer partials.
- A trimmed site data file with title, URL, language, and author.
  - The URL is `https://marcusgrant.se`, even before it serves.
- Choose the DOM-parsing tool for structural tests.
  - Record it in the front-end section of `CONTRIBUTE.md`.
- Visual review applies.

### ft/article-render

- Render articles at `/article/<year>/<slug>/`.
  - This follows `design/content-contract.md`.
- h-entry markup per `design/indieweb.md`.
  - It is pinned by structural tests.
- Add a `collection:` frontmatter key to the content contract.
  - Only the key.
  - The registry, pages, and validator stay deferred.
- Assign layouts from computed data, not frontmatter.
  - See the findings in design/architecture.md.
- Visual review applies.

### ft/css-foundation

- Needs a ruling first.
  - Gruvbox as the palette, or only a dark-mode reference.
- A semantic token layer, with no raw hex outside it.
- About four numbered stylesheets in cascade order, no bundler.
- An asset-hash filter for cache busting, test-driven.
- Light-first with a dark override.
  - Accents swap roles.
- Bring `design/css.md` in line with these rules.
- Visual review applies.

### ft/build-footer

- A git data file with the renderer's commit hash and date.
- Needs a ruling.
  - Commit date or build time.
- The footer renders both.
- Visual review applies.
- build-info.json records only the renderer's commit.
  - marcustack owns the content commit.

### ft/slash-pages

- A pages directory with a directory data file.
  - It sets the layout and `/<slug>/` permalinks.
- `/about/`, `/colophon/`, and the no-JS page.
- The colophon credits brennan.day and Gruvbox.
  - This follows `design/brennan-day.md`.
- The no-JS page states what works and what degrades.
  - It covers this site's own features.
- Visual review applies.

### ft/indieweb-head

- The webmention link tag for webmention.io.
- Homepage h-card and rel-me links from an identity data file.
  - This follows `design/indieweb.md`.
- The Bluesky DID file.
- Acceptance waits on marcusgrant.se serving this site.
  - webmention.io registration
  - The rel-me round trip with each silo
  - The DID resolving under the domain
- Serving the domain belongs to marcustack, not this repo.

### ft/feed

- One feed at `/feed.xml`.
- `design/content-contract.md` also promises two more feeds.
  - They are `/article/feed.xml` and `/note/feed.xml`.
  - Build them, or record them as deferred in the contract.
- The feed is a renderer-owned virtual template.
  - Its body includes a file from the includes directory.
  - Its collection glob is relative to the project root.
  - See the findings in design/architecture.md.

### ft/plain-text-alternate

- A plain-text version of each article, linked as an alternate.
- Design open: what text, at what URL, linked how.

### doc/micropub-plan

- Not ordered against the entries above.
- Plan Micropub in `doc/design/`.
- The MVP is static-only and CDN-only.
  - Micropub needs compute, so it is deferred.
- Record the mechanism.
  - An authenticated endpoint that commits to the content repo.
  - It then triggers a rebuild.
