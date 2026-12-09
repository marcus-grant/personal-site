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
  - marcustack stages the content repo at a pinned ref.
  - It passes the path to the renderer.

#### Open question: reading content

11ty reads one input directory and has no multi-input support
(11ty issue #2353).
How the renderer reads content at `CONTENT_PATH` is not yet decided.
The content ref recorded in `build-info.json` comes from the same open
mechanism.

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
  "content_ref": "abc123...",
  "renderer_ref": "def456...",
  "theme_version": "inline",
  "built_at": "2026-04-29T14:30Z"
}
```

This is for marcustack to answer questions like "what content was live
on date X" and "what renderer produced this build".

## marcustack integration

[marcustack](https://github.com/marcus-grant/marcustack) is the
ecosystem's orchestrator.

- It stages content into `CONTENT_PATH`.
- It runs this renderer's build.
- It deploys to BunnyCDN.
- It pins the three refs (content, renderer, theme).

The renderer neither fetches content nor deploys.
marcustack's stages for this renderer are not built yet.
