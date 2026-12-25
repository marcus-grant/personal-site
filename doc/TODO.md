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

### doc/post-contract

- It waits until marcustack's stage that builds and assembles this site
  is closer to ready.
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

- It waits until marcustack's stage that builds and assembles this site
  is closer to ready.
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

- It waits until marcustack's stage that builds and assembles this site
  is closer to ready.
- A listing page at `/post/` for every post.
- At the article and note split it grows into per-type listings.
  - `/article/` and `/note/`, each listing only its type.
- Each type's listing is the parent crumb in its posts' trails.
- How post type and listing membership reach each page is open.
  - Decide it when ft/article-render is planned, since it builds trails.
- The listing replaces the placeholder `src/page/post.md`.
  - It takes the same address, `/post/`.
- Undecided:
  - Whether the home page lists the newest posts.
- On a phone 390 pixels wide:
  - Three navbar links fit on one line beside the site's title.
  - Four do not.
- Visual review applies.

### doc/about-page

- `/about/` is a placeholder.
  - It waits for the maintainer to:
    - Decide how it is organized.
    - Write it.
- That includes the projects section.
  - It is a short list, chosen by hand, of things made or in progress.
- Projects may later get a page of its own.
  - Its address is not decided.
  - It carries none of the permanence that post addresses do.
- The second h-card, from `design/indieweb.md`, is not there yet.
  - It waits for the maintainer to write this page.

### ft/identity-data

- Filling in `src/_data/identity.json` waits for a deploy.
  - marcustack has to have deployed this site.
- The maintainer then supplies:
  - The name, photo, pronoun and note.
  - The profiles.
- The photo file goes in `src/asset/`.
- The h-card has no styles of its own yet.
  - Visual review applies once it shows real details.
- These wait until marcusgrant.se serves this site:
  - Registering the site with webmention.io.
  - Checking that each profile links back to this site.
  - Checking that this site links to each profile.
- Serving the domain belongs to marcustack, not to this repository.
- The build has no Bluesky DID file.
  - The handle is verified by a DNS record that marcustack manages.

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

### chr/package-update

- Update the development packages with known vulnerabilities.
- It waits until the guest wedding gallery is deployed.
- `npm audit` listed 18 on 2026-12-25, all rated high.
- `npm audit --omit=dev` listed none, so visitors get none of that code.
  - Some of the packages run during the build.

### chr/eleventy-types

- Remove the type check exemptions, in full or in part.
  - `CONTRIBUTE.md`, "Style and formatting", says why they exist.
- It waits for a stable Eleventy release that ships types.
  - Upgrading to that release comes first.
- The list of exempt files is in `test/script/typecheck.test.js`.
  - Each file leaves the list with its comment removed.

### chr/curated-lint

- Add a curated, named list of lint rules.
  - Each rule is chosen for the defects it catches.
  - The list changes only when someone edits it.
- Planning decides whether it extends the preset or replaces it.
- Deferred until the code shows which rules matter.
- ESLint's `all` config is not an option.
  - It turns on rules that conflict with each other.
  - It changes with every ESLint release.

### chr/b3c32-rust

- When b3c32 has a Rust release, replace the uv command with it.
  - Only `fileCode` in `config/b3c32.js` should change.
  - `design/css.md`, "Published names", records the command.

### doc/micropub-plan

- Not ordered against the entries above.
- Plan Micropub in `doc/design/`.
- The MVP is static-only and CDN-only.
  - Micropub needs compute, so it is deferred.
- Record the mechanism.
  - An authenticated endpoint that commits to the content repo.
  - It then triggers a rebuild.

### ft/build-date

- Deferred, and not ordered against the other entries.
- Question: does the footer show a date, and which one?
- A commit date changes only when this repository's commit changes.
- A build time changes every page on every build.
  - The deploy is expected to upload only files whose content changed.
  - It would then upload every page each time.
- Neither date says when the content last changed.
