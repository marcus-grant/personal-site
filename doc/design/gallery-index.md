# Gallery index

The gallery index is the list of galleries the `/gallery/` page shows.
It is a contract: marcustack writes the file, and this renderer reads it.
This document is the only place that states its shape.

No gallery title, URL or count is kept in this repository.
The index is the only source of them.

## Location

`GALLERY_INDEX_PATH` is an environment variable naming the file.

- It is required, like `CONTENT_PATH`.
- A relative path resolves against the working directory of the build.

## Shape

The file is JSON.
It holds one array, in display order.

```json
[
  {
    "title": "Example gallery",
    "url": "https://gallery.example/gallery/example/",
    "photo_count": 12
  }
]
```

- `title`
  - A non-empty string.
- `url`
  - A string holding an absolute URL.
  - It starts with `http://` or `https://`.
- `photo_count`
  - An integer, zero or more.

All three fields are required.
Unknown keys are ignored.
An empty array is valid, and the page then says there are no galleries.

## Failure rules

A bad index fails the build before the content is mounted.
Nothing is skipped or repaired.
Every error names `GALLERY_INDEX_PATH`.

- The build fails when:
  - the variable is unset or empty;
  - the file is missing, unreadable, or not a regular file;
  - the file is not valid JSON, or not an array;
  - an entry is not an object, or a field breaks the shape.
- An error about an entry names its index, counted from zero.
  - It also names the field at fault.
- An error never quotes the file.
  - The variable may point at the wrong file, which may hold a secret.

## Where it lives in the code

- `config/gallery-index.js` reads and validates the file.
- `eleventy.config.js` gives the list to templates as `galleryIndex`.
- `test/fixture/gallery/index.json` is a valid example.
  - It serves local builds that have no real index.
