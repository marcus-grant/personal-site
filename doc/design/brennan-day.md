# brennan.day as a reference

brennan.day is an Eleventy personal site.
Its upstream is <https://gitlab.com/brennankbrown/brennan.day>.
This site uses it as a reference for web-commons habits, legibility,
and pragmatics.
Its author's writing workflows are not adopted.

Many of its features exist because of its volume.
It holds hundreds of posts.
This site takes the habits that are cheap at any size.

This note records what is taken.
It points to a local fork for everything else.

## Taken into the MVP

- Slash pages.
  - One markdown file per page, in `src/page/`.
  - A directory data file sets the layout.
  - It also sets a `/<slug>/` permalink.
  - `/about/`, `/colophon/` and `/post/` exist.
    - `/post/` is a placeholder.
- Build commit in the footer.
  - The footer's source link shows the renderer repo's commit.
  - The date is deferred.
    - See ft/build-date in [`../TODO.md`](../TODO.md).
- A `collection:` frontmatter key.
  - Only the key is taken.
  - The collection registry, pages, and validator are deferred.
- A plain-text alternate.
  - The reference links to a separate host.
  - This site needs its own design, which is open.
- Webmention receiving through webmention.io.
  - The head link tag is taken.
  - Fetching mentions at build time comes later.
- Small build habits.
  - Cache busting by content, for stylesheets.
  - [`css.md`](./css.md) describes this site's published names.

## Deferred

These exist in the reference because of volume.

- A post graph.
- Two RSS feed granularities.
- Curated collections.
- The Eleventy config split into modules.
- OG image generation.

## Not taken

- A page on JavaScript.
  - It would state what works and what degrades without it.
  - This site has no JavaScript, and the colophon says so.

## CSS findings

This section moves to the shared theme project at its convergence
pass.
That project is `retro-theme`.
See [`css.md`](./css.md) for this site's CSS posture.

- Stylesheets are split into numbered files in cascade order.
  - They are linked in order with no bundler.
  - Opt-in extras load only from the layouts that need them.
- Light-first tokens sit on `:root`.
  - A `prefers-color-scheme` override covers the no-JS case.
  - Explicit light and dark classes come after it.
  - A pre-paint script sets those classes.
  - The script reads localStorage and falls back to matchMedia.
- Accents swap roles between modes rather than inverting.
- A forced-colors fallback and a reduced-motion reset are present.
- Serif body text, heavy sans headings.
  - Monospace for metadata, tags, and code.
  - Markdown shows as chrome, such as a `#` before tags.
- Cheap ornament carries character.
  - An 88x31 badge grid.
  - A scroll-progress header gradient.
- Gaps: no print styles and no `prefers-contrast` handling.

### Accessibility lesson

Stock Gruvbox light fails contrast broadly.
It survives in the reference only because color is limited to ornament.

The reference moved one accent for WCAG AAA.
The change was from `#cc241d` to `#8a1814`.

- It cost 61 lines across 12 files.
- It still missed spots.
  - Components hard-coded hex values.

Hence this site's semantic token layer.

- Components cannot bypass the token layer.
- No raw hex appears outside it.

### The palette

Gruvbox is this site's palette in both light and dark modes.
A System 7 look is a medium-term goal, not the starting palette.
[`css.md`](./css.md) says how the colors are used.

## Licensing and credit

The reference's code is AGPL-3.0-or-later.
Its content is CC BY-SA 4.0.

Practice here is to write this site's own code from the ideas.
Copying is permitted by the license, but it is not the practice.

- Gruvbox palette values come from upstream Gruvbox.
  - Gruvbox is MIT licensed.
  - They do not come from the reference.
- The exception is occasional CSS rule blocks copied directly.
  - A stylesheet holding one adds an origin line to its header.
  - The line goes after the description.
  - Its `License:` line stays AGPL-3.0-or-later.
- The reference's `LICENSE` grants an additional permission.
  - It is under AGPL section 7.
  - Read it in the fork before copying anything.

The origin line reads:

    Derived from brennan.day, commit <hash>,
    Copyright 2025-2026 Brennan Kenneth Brown.

Credit goes to the reference for styling and web-commons practices.
Credit goes to Gruvbox for the palette.
Both appear on the colophon, at `/colophon/`.

## Studying it further

Fork the upstream repo and clone the fork locally.
Investigate there.
Do not query the upstream server.

The author commits in very small steps.
Searching history navigates it better than reading files at HEAD.

- `git log -S` on hex values.
- `git log --grep` on theme words.

These commits are confirmed in a local fork.

- `f133f40` (2025-12-29)
  - The Gruvbox palette is established.
- `47fcf5c` (2026-09-28)
  - Gruvbox is replaced by a greyscale base with Moonflower accents.
- `47fcf5c~1`, which is `4b7ceac`
  - It is the last Gruvbox state.
  - It is the terminal-flavored reference to study.
- `abb77ea` (2026-09-28)
  - The `oldnet/` sub-site migrated off Gruvbox.
  - `oldnet/` is a small serif theme for a Gemini blog.
  - It is not the terminal reference.

## Related projects

- `retro-theme` (planned)
  - Receives the CSS findings section at convergence.
- `galleria` (exists)
  - Its CSS is duplicated with this repo's until convergence.
