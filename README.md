# personal-site

The `11ty`-based renderer for [marcusgrant.se](https://marcusgrant.se).
Reads markdown content from `CONTENT_PATH`
and a list of galleries from `GALLERY_INDEX_PATH`,
builds static HTML into `_site/`.
[marcustack](https://github.com/marcus-grant/marcustack) stages the content,
writes the gallery list and deploys the output.
This repo is the renderer only.
Content lives in
[`personal-site-content`][content]
as its own repo.
The renderer reads from a configurable path (`CONTENT_PATH`) so content and
renderer can evolve independently.

## First look

Building the site needs Node, `just` and `uv`.
The first build on a machine downloads b3c32 through uv, so it needs
network access.
`doc/usage/build.md` lists every requirement.

```bash
# Clone both repos as siblings
git clone git@github.com:marcus-grant/personal-site.git
git clone git@github.com:marcus-grant/personal-site-content.git
cd personal-site
# Activate the git hooks
just setup
# Point the renderer at the content repo
export CONTENT_PATH=../personal-site-content
# Point it at a gallery index; this one is an example
export GALLERY_INDEX_PATH=test/fixture/gallery/index.json
# Install dependencies, build the site
npm install
just build
# Or run the dev server with live reload
just serve
```

Output lands in `_site/`.

Pico CSS is stored in `vendor/pico/`.
`just vendor-pico VERSION` stores another release of it.

## Documentation

Project docs live in [`doc/`](./doc/).
Start at [`doc/README.md`](./doc/README.md) for the index.

- [`doc/design/`](./doc/design/)
  - architecture, content contract, gallery index.
  - IndieWeb implementation, CSS posture.
  - What this renderer is making.
- [`doc/usage/`](./doc/usage/)
  - 11ty config, build recipes.
  - How to run and develop it.
- [`doc/CONTRIBUTE.md`](./doc/CONTRIBUTE.md)
  - How work is planned, tested, committed, and documented.
  - Read it before contributing.

## License

AGPL-3.0-or-later. See [`LICENSE`](./LICENSE).
Content lives in `personal-site-content` and
is licensed separately under CC BY-NC 4.0.

[content]: https://github.com/marcus-grant/personal-site-content
