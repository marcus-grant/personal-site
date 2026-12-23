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
- `jsconfig.json` for editor type checking of JSDoc types.
- The neostandard lint preset, with two style overrides.
- `src/content`, where the build mounts the content checkout.
- A base layout, head partial and site data file.
- A placeholder home page at `/`.
- Shared navbar and footer partials that also render under Jinja2.
  - A conformance test renders them in both engines.
- linkedom for structural tests of built pages.
- The per-PR review workflow in `doc/QA.md`.

### Changed

- Renderer code relicensed to AGPL-3.0-or-later.
- Docs now assign content staging and deploy to marcustack.
- The test gate runs `node --test 'test/**/*.test.js'`.
- Content markdown is no longer run through a template engine.
- build-info.json no longer carries content_ref.
- The gate runs ESLint before the tests.
- Node 22.13.0 or later is required.
- `resolveContentDirs` requires its options argument.
- CONTRIBUTE's code conventions cover JSDoc and the linter.
- Editor type checking is strict, over a list of files that only grows.
- CONTRIBUTE records the lint preset and the strict list rules.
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

### Removed

- The sync-content script and its doc.
- `doc/usage/convention.md`, absorbed into CONTRIBUTE.

[keepachangelog]: https://keepachangelog.com/en/1.1.0/
[semver]: https://semver.org/spec/v2.0.0.html