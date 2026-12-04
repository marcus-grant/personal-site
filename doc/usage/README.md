# Usage

Operational documentation for the personal-site renderer.
Covers the build pipeline and project conventions.

## Topics

- [`build.md`](./build.md)
  - 11ty configuration, justfile recipes, build-info metadata.
- [`convention.md`](./convention.md)
  - TDD posture, just as task runner, semver, changelog discipline,
    licensing.

## Quick reference

Build the site:

    just build

Run the dev server:

    just serve

Content comes from `CONTENT_PATH`.
Staging and deploying it are marcustack's jobs.
