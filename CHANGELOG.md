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

### Changed

- Renderer code relicensed to AGPL-3.0-or-later.
- Docs now assign content staging and deploy to marcustack.
- The test gate runs `node --test 'test/**/*.test.js'`.
- Content markdown is no longer run through a template engine.
- build-info.json no longer carries content_ref.

### Removed

- The sync-content script and its doc.
- `doc/usage/convention.md`, absorbed into CONTRIBUTE.

[keepachangelog]: https://keepachangelog.com/en/1.1.0/
[semver]: https://semver.org/spec/v2.0.0.html