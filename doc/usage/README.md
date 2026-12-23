# Usage

Operational documentation for the personal-site renderer.
Covers the build pipeline.

## Topics

- [`build.md`](./build.md)
  - 11ty configuration, development requirements, justfile recipes.
  - Build-info metadata, and viewing the dev server from another device.

## Quick reference

Build the site:

    just build

Run the dev server:

    just serve

Content comes from `CONTENT_PATH`.
Staging and deploying it are marcustack's jobs.
