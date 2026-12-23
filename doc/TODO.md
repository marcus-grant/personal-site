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

### chr/per-pr-review

- Meet every prerequisite in `QA.md`, "Per-PR review".
  - Branch protection on main is set by the maintainer.
- A `just setup` recipe that activates the tracked hooks.
- A pre-commit hook that runs `just check` and refuses commits on main.
- `.claude/settings.json` denying hook bypasses and `gh`.
- CI on GitHub Actions for every PR.
  - It runs `just check` and validates every commit message.
  - It needs Node, python3 and uv, as `usage/build.md` lists.
  - The suite passes on a clean runner before CI becomes required.
- Tests of the enforcement itself, as `QA.md` lists.
- A port parameter for `just serve`.
- The next PR, ft/gallery-listing, runs under per-PR review.

### ft/gallery-listing

- A `/gallery/` page listing each gallery collection.
  - Title, link and photo count, from a hand-maintained data file.
  - marcustack's collection registry replaces the file later.
    - The page itself does not change.
- Galleries stay on their own host for now.
  - Collection URLs are absolute, read from site data.
  - No URL is written into a template.
- A Galleries link in the navbar.
  - It need not be the final shared navbar if that slows the launch.
- It goes public together with the guest wedding collection.
- Follow-ups in other repos, planned there:
  - normpic, galleria and marcustack each run their own lane.
    - Each prepares the guest wedding collection in its repo.
  - galleria adds its own Galleries link.
- Visual review applies.

### doc/post-contract

- Rewrite `design/content-contract.md` for the post model.
  - It must land before any content is rendered.
- Every entry is a post, of one type for now.
- Every post has one permanent permalink: `/post/YYYY/MM/DD/slug/`.
  - The date is the original publish date, stored once.
  - The slug is stored once.
  - Neither is regenerated from editable fields.
    - Correcting a title or a date never moves a URL.
  - That promise is the contract; listings and feeds can change.
  - This replaces the type-prefixed permalinks.
- Articles and notes come later, following IndieWeb usage.
  - A post with a title is an article; one without is a note.
  - Markdown in the content repo is an article by default.
  - `/article/` and `/note/` become listings and feeds.
    - They point at `/post/` permalinks, never at second copies.
  - The note key shape and how notes are created stay open.
- Field names and how the stored date is held are open.
  - Decide them against the code.
  - Propose them to the maintainer before the contract changes.
- Settle how post files are laid out on disk.
  - The layout block shows `article/<year>/<slug>/index.md`.
  - The prose says `article/<year>/<slug>.md`.
  - The content repo uses `<slug>.md`.
  - Output paths come from permalink rules, never from folders.
    - So the layout serves authoring only.
  - Leaning: no type folders, with the type held in metadata.
    - `CONTENT_DIRS` would then name one posts directory.
    - Open: whether a creation-date tree stays below it.
- Bring the feed list in `usage/build.md` in line.
- Open: whether the contract moves to the content repo.
  - It would move along with the future validator.
  - The maintainer decides.

### ft/article-render

- Render posts at `/post/YYYY/MM/DD/slug/`.
  - This follows `design/content-contract.md`.
  - It needs doc/post-contract merged first.
- Replace the permalink rule that keeps content's input paths.
  - `contentPermalink` in `config/content-mount.js` gives way.
- h-entry markup per `design/indieweb.md`.
  - It is pinned by structural tests.
- Add a `collection:` frontmatter key to the content contract.
  - Only the key.
  - The registry, pages, and validator stay deferred.
- Assign layouts from computed data, not frontmatter.
  - See the findings in design/architecture.md.
- Pass the navbar a breadcrumb trail on post pages.
  - The parent crumb is the post type's listing page.
  - Every crumb except the current page links to a page that exists.
- Visual review applies.

### ft/post-listing

- A listing page at `/post/` for every post.
- At the article and note split it grows into per-type listings.
  - `/article/` and `/note/`, each listing only its type.
- Each type's listing is the parent crumb in its posts' trails.
- How post type and listing membership reach each page is open.
  - Decide it when ft/article-render is planned, since it builds trails.
- Visual review applies.

### ft/css-foundation

- Gruvbox is the palette in both light and dark modes.
  - It follows brennan.day's earlier Gruvbox styling.
  - See `design/brennan-day.md`.
- Light mode does not use stock Gruvbox's cream background.
  - It reads too yellow.
  - Use a less yellow, paper-like tone that suits the other colors.
  - Propose candidates for the maintainer's visual review.
- Light-mode accents are adjusted for contrast.
  - Stock Gruvbox light fails contrast.
- A System 7 look is a medium-term goal, not the starting palette.
- A semantic token layer, with no raw hex outside it.
- About four numbered stylesheets in cascade order, no bundler.
- An asset-hash filter for cache busting, test-driven.
- Light-first with a dark override.
  - Accents swap roles.
- Bring `design/css.md` in line with these rules.
- Update the palette note in `design/brennan-day.md`.
  - It still calls the palette open.
- Style the navbar and footer through the class names they carry.
  - Those names match galleria's, so the CSS can converge later.
- Visual review applies.

### ft/build-footer

- A git data file with the renderer's commit hash and date.
- Needs a ruling.
  - Commit date or build time.
- The footer renders both.
- Visual review applies.
- build-info.json records only the renderer's commit.
  - marcustack owns the content commit.
- The footer is a shared partial; see `CONTRIBUTE.md`.
  - Commit data enters through its input object, in the subset.

### ft/slash-pages

- A pages directory with a directory data file.
  - It sets the layout and `/<slug>/` permalinks.
- `/about/`, `/colophon/`, and the no-JS page.
- The colophon credits brennan.day and Gruvbox.
  - This follows `design/brennan-day.md`.
- The no-JS page states what works and what degrades.
  - It covers this site's own features.
- Site links go in the navbar, through its input object.
  - A nested `<nav>` inside the header, with its own label.
- Visual review applies.

### ft/indieweb-head

- The webmention link tag for webmention.io.
- Homepage h-card and rel-me links from an identity data file.
  - This follows `design/indieweb.md`.
- No Bluesky DID file in the build.
  - The handle is the apex, verified by a DNS TXT record.
  - marcustack manages that record.
- Bring the lists in `design/indieweb.md` in line with the list rule.
  - Several still use wrapped continuation lines.
- Acceptance waits on marcusgrant.se serving this site.
  - webmention.io registration
  - The rel-me round trip with each silo
- Serving the domain belongs to marcustack, not this repo.

### ft/feed

- One feed at `/feed.xml`, covering every post.
- Per-type feeds wait for the article and note types.
  - They will sit at `/article/feed.xml` and `/note/feed.xml`.
  - Their entries link to `/post/` permalinks.
- The feed is an ordinary template in `src/`.
  - Its collection glob is relative to the project root.
    - Content is matched as `src/content/...` paths.
  - See the findings in design/architecture.md.

### ft/plain-text-alternate

- A plain-text version of each article, linked as an alternate.
- Design open: what text, at what URL, linked how.

### tst/strict-tests

- Bring the test files onto the strict type-checking list.
- Judge each file on its own.
  - A file joins only if making it strict is worth the effort.
  - See the ratchet rules in `CONTRIBUTE.md`.
- Tests that import `eleventy.config.js` cannot join yet.
  - That includes `test/config/build.test.js`.
  - They wait for Eleventy to publish types.
- `test/config/content-path.test.js` is the candidate.
- Each file that joins does so in its own commit.

### chr/curated-lint

- Add a curated, named list of lint rules.
  - Each rule is chosen for the defects it catches.
  - The list changes only when someone edits it.
- Planning decides whether it extends the preset or replaces it.
- Deferred until the code shows which rules matter.
- ESLint's `all` config is not an option.
  - It turns on rules that conflict with each other.
  - It changes with every ESLint release.

### doc/micropub-plan

- Not ordered against the entries above.
- Plan Micropub in `doc/design/`.
- The MVP is static-only and CDN-only.
  - Micropub needs compute, so it is deferred.
- Record the mechanism.
  - An authenticated endpoint that commits to the content repo.
  - It then triggers a rebuild.
