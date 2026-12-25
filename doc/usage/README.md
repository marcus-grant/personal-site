# Usage

Operational documentation for the personal-site renderer.
Covers the build pipeline.

## Topics

- [`build.md`](./build.md)
  - 11ty configuration, development requirements, justfile recipes.
  - The footer's source link.
  - Viewing the dev server from another device.

## Quick reference

Build the site:

    just build

Run the dev server:

    just serve

Both need `CONTENT_PATH` and `GALLERY_INDEX_PATH`.
[`build.md`](./build.md), "Input and output", says what each holds.
Supplying both and deploying the output are marcustack's jobs.
