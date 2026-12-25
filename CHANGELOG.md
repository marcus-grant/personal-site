# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog][keepachangelog].
This project adheres to [Semantic Versioning][semver].

## [Unreleased]

### Added

- The commit-msg hook.
- `doc/CONTRIBUTE.md` and `doc/QA.md`.
- The brennan.day reference note.
- `doc/TODO.md`.
- Building from the content checkout at CONTENT_PATH.
- A content-type allowlist; other files in the content repo are not published.
- ESLint in the pre-commit gate.
  - JSDoc is required on exported functions.
- Strict type checking of JSDoc types in the pre-commit gate.
  - It covers every JavaScript file except three that call Eleventy.
  - `just typecheck` runs it alone.
- typescript as a dev dependency.
- The neostandard lint preset, with two style overrides.
- `src/content`, where the build mounts the content checkout.
- A base layout, head partial and site data file.
- A placeholder home page at `/`.
- Shared navbar and footer partials that also render under Jinja2.
  - A conformance test renders them in both engines.
- linkedom for structural tests of built pages.
- The per-PR review workflow in `doc/QA.md`.
- A pre-commit hook that runs `just check` and refuses commits on main.
- `just setup`, which activates the tracked hooks.
- CI on GitHub Actions for every branch except main.
- `script/check-message`, which checks each commit message a branch adds.
- Tests of the hooks, `just setup` and the message check.
- A port parameter for `just serve`.
- A gallery page at `/gallery/`, listing the galleries in the gallery index.
- `doc/design/gallery-index.md`, the contract for that index.
- Site links in the navbar, starting with Galleries.
- Pico CSS 2.1.1, stored in `vendor/pico/`, and `just vendor-pico`.
- Gruvbox colors in light and dark mode, following the system setting.
- Styles for the page, the header, the footer and the gallery list.
- Stylesheets published under names that carry a code of their contents.
- The footer's source link shows and opens the commit that built the page.
- About and colophon pages at `/about/` and `/colophon/`, from `src/page/`.
- A placeholder posts page at `/post/`.
- Posts and About links in the navbar, and footer links starting with Colophon.
- A webmention tag for webmention.io, on every page with the base layout.
- A home page h-card and its data file, which is empty for now.

### Changed

- Renderer code relicensed to AGPL-3.0-or-later.
- Docs now assign content staging and deploy to marcustack.
- The test gate runs `node --test 'test/**/*.test.js'`.
- Content markdown is no longer run through a template engine.
- The gate runs ESLint, then the type check, then the tests.
- Node 22.13.0 or later is required.
- `resolveContentDirs` requires its options argument.
- CONTRIBUTE's code conventions cover JSDoc and the linter.
- CONTRIBUTE records the lint preset and the type check rules.
- `src/` is the Eleventy input root; content is mounted inside it.
  - Builds no longer fail on a content path named like the renderer's.
- Content keeps its output paths through a permalink rule.
- Eleventy no longer reads `.gitignore`.
- Assets are copied only, never rendered as pages.
- `resolveContentPath` replaces `resolveContentDirs`.
- Docs record the canonical apex host and DNS-verified Bluesky handle.
- uv is required to run the test suite.
- CONTRIBUTE's lint conventions point at `eslint.config.js`.
- Per-PR review replaces per-commit review in `doc/QA.md`.
- `.claude/` is ignored by git.
- The test suite also requires git, just and python3.
- `doc/QA.md` places Claude Code permission rules in the user account.
- CONTRIBUTE points to `doc/QA.md` for when visual review happens.
- Builds require `GALLERY_INDEX_PATH`, naming a valid gallery index.
- Shared partials may take integer fields.
- The run in `doc/QA.md` starts with `npm ci`.
- uv is now required to build the site, not only to test it.
  - The first build on a machine needs network access.
- A page with a title shows it before the site's name in its browser tab.

### Removed

- The sync-content script and its doc.
- `doc/usage/convention.md`, absorbed into CONTRIBUTE.

[keepachangelog]: https://keepachangelog.com/en/1.1.0/
[semver]: https://semver.org/spec/v2.0.0.html