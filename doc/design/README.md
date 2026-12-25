# Design

Architecture and design context for the personal-site renderer.
Read this first for the high-level picture.
Each topic has its own file in this directory for the full detail.

## Topics

- [`architecture.md`](./architecture.md)
  - Two-repo split (renderer and content).
  - Three-input build provenance (content, renderer, theme refs).
  - marcustack integration.
- [`content-contract.md`](./content-contract.md)
  - Frontmatter schema, singular field names, ISO 8601 minutes UTC.
  - URL structure for articles, notes, tags.
  - Post types (article and note) and their on-disk layout.
- [`gallery-index.md`](./gallery-index.md)
  - The list of galleries marcustack writes and this renderer reads.
  - Its variable, shape and failure rules.
- [`indieweb.md`](./indieweb.md)
  - Microformats markup on posts and homepage h-card.
  - Webmention endpoint via webmention.io.
  - Identity anchor for fediverse and Bluesky.
  - POSSE strategy and progression ladder.
- [`css.md`](./css.md)
  - PicoCSS as base, BEM class naming.
  - In-repo CSS treated as proto-theme for eventual extraction.
  - Colors, published stylesheet names, and the plan for a shared theme.
- [`brennan-day.md`](./brennan-day.md)
  - What this site takes from the brennan.day reference site.
  - CSS findings, licensing and credit, and how to study it further.

## Reading order

Read in the order listed above.
Architecture sets the structural context.
Content contract defines the content the renderer consumes.
Gallery index defines the gallery list it consumes.
IndieWeb covers the federation and identity layer.
CSS posture wraps up the visual layer and its extraction trajectory.
The brennan.day note records what is taken from a reference site.

## Related projects

The personal-site renderer is one component in a wider ecosystem.
The ecosystem is greater than the sum of its parts.
Status values used below: exists, planned, deferred.

- `personal-site-content` (exists)
  - Sibling repo holding markdown content this renderer consumes.
  - Frontmatter schema is enforced from there in the long term.
- `retro-theme`, the shared CSS theme repo (deferred)
  - Will eventually extract shared CSS from this renderer and the
    gallery project to unify look and feel across the ecosystem.
- [marcustack](https://github.com/marcus-grant/marcustack) (exists)
  - Owns content staging, build runs and deploy for this renderer.
  - Those stages are not built yet.
- Galleria (exists)
  - Static gallery generator.
  - Future co-tenant of the shared theme alongside this renderer.
- [depo](https://github.com/marcus-grant/depo) (active, separate project)
  - Provides `depo://` URI scheme.
  - Notes will eventually reference rich content via depo URIs.
  - Content addressed and URL shortening content store.
- zk-notes (planned)
  - Zettelkasten knowledge base served on a subdomain.
  - Distinct from the IndieWeb "note" post type defined here.
