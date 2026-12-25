# CSS posture

CSS for the personal-site renderer lives in this repository.
This is not throwaway provisional CSS.
It is the first draft of what the shared theme, retro-theme, will
extract.

## The posture

retro-theme is a planned ecosystem project.
It does not exist yet.
"Shared theme" below says how it comes to be.

Until then, this renderer ships with its own CSS.
That CSS is designed as proto-theme: class names, custom properties,
and component patterns anticipate the eventual contract.
When extraction happens, the move is mechanical.
Files relocate, paths update, the patterns survive.

## Foundations

### PicoCSS as base

PicoCSS is the foundation layer.
Classless by default; styles attach to semantic HTML elements.
Minimal opinion, easy to extend.
Choosing it now aligns with the eventual theme's foundation, so
extraction is not also a foundation rewrite.

- The version is 2.1.1.
  - Changing it is the maintainer's decision.
- It is stored in `vendor/pico/` and never loaded from a CDN.
  - The stylesheet and licence are as released.
  - `pico.json` records the version and the stylesheet's b3c32 code.
  - `just vendor-pico VERSION` stores a release.
    - See [`../usage/`](../usage/).

### BEM for custom classes

All custom classes follow Block__Element--Modifier conventions.

- Block: `.post`, `.h-card`, `.tag-list`.
- Element: `.post__title`, `.post__byline`, `.tag-list__item`.
- Modifier: `.post--note`, `.post--article`, `.tag-list--inline`.

BEM matches what the eventual shared theme will use.
Renderer commits to it from day one so extraction is rename-free.

### Custom properties

Color, spacing, and typography tokens are CSS custom properties on
`:root`.

- Override PicoCSS variables where they exist.
- Define renderer-specific tokens where Pico does not cover the need.

The token names anticipate the eventual theme's namespace.
When the theme ships, tokens move to the theme and renderer references
stay valid.

## Colors

### Two layers

Color variables come in two layers, both defined in
`src/css/10-color.css`.

- `--gruvbox-*` names the palette colors and holds the hex values.
- `--color-*` names what a color is for, and refers to the first layer.
  - Examples are the page background, text, secondary text, links and
    borders.

No other stylesheet of the renderer's own holds a color value or names a
palette color.
`test/style/color.test.js` enforces both.
Of color values, it catches hex colors, `rgb()`, `hsl()`, `white` and `black`.

Pico's color variables for text, links, borders, surfaces, selected text
and marked text are set from the second layer.
Those for forms, buttons and other widgets, and its icons, keep Pico's
values.
No page uses those elements yet.

### Palette

Gruvbox is the palette in both light and dark modes.
It follows brennan.day's earlier Gruvbox styling.
See [`brennan-day.md`](./brennan-day.md).

- Light mode does not use stock Gruvbox's cream background.
  - It reads too yellow.
  - A paper-like tone replaces it.
- Dark mode uses the stock Gruvbox dark colors.
- Light values come first, with a `prefers-color-scheme` override for
  dark mode.
  - The mode follows the visitor's system setting.
  - There is no switch on the page and no script.
- Accents swap roles between modes rather than inverting.
  - Light mode takes Gruvbox's darker accent shades, for contrast.
  - Dark mode takes its brighter ones.
- A System 7 look is a medium-term goal, not the starting palette.

### Contrast

Text and links have a contrast ratio of at least 4.5 to 1 against every
background they appear on, in both modes.
No test checks this, so measure it when a color changes.

- Every surface takes the page background.
- Selected text and `mark` have backgrounds visibly different from the
  page's.
  - Selected text takes one color, links included.
  - A link in marked text takes the mark's text color.

## Stylesheets

The renderer's own stylesheets are in `src/css/`, numbered in cascade
order.
There is no bundler.

- `10-color.css`: the two color layers and Pico's color variables.
- `20-base.css`: page width, spacing and typography.
- `30-chrome.css`: the shared header and footer partials, nothing else.
  - It moves to the shared theme with them.
  - It reads only `--color-*`, Pico's variables and its own.
    - `test/style/chrome.test.js` enforces this.
- `40-gallery.css`: the gallery list.

Every page links Pico first, then these in the order of their numbers.
A stylesheet there without a number fails the build.

### Published names

Each stylesheet is published as `STEM-CODE.css`, so a changed file
always gets a new name.

- STEM is the file name without `.css`, or without `.min.css`.
- CODE is the first 8 characters of the file's b3c32 code.
- Pico is published as `pico-XCAQRRCZ.css`.
  - Galleria publishes the same file under that name.
  - Both sites must give identical files identical names.

The build computes each code with this command, which takes one path:

    uv tool run --from b3c32==0.0.4 b3c32sum --no-progress PATH

`config/b3c32.js` is the only place it runs.
A Rust version of b3c32 will replace the command there.
The code is never computed another way, and no other hash is used.

### Output

Every build writes the stylesheets to the output's `css/` directory.
The directory holds nothing else, and older files are deleted.
marcustack's deploy uploads whatever the output holds.
A leftover file would be published and never removed.

## Micro-formats interaction

Micro-formats classes and BEM classes coexist on the same elements.

- `h-entry` is structural (micro-formats); `.post` is stylistic (BEM).
- Both live on the same article element.
- Styling can hook on either.
- Useful pattern: style on the structural class where the styling is
  semantic (e.g., `.h-card` as a card-like surface), style on the BEM
  class where the styling is purely visual.

The micro-formats classes the renderer will produce (per
[`./indieweb.md`](./indieweb.md)):

- `h-entry`, `e-content`, `dt-published`, `u-url`, `p-author`, `p-name`,
  `u-syndication` on posts.
- `h-card`, `p-name`, `u-photo`, `u-url`, `p-pronoun`, `p-note` on
  identity surfaces.

These are stable inputs to the eventual theme contract.

## Layering rule

If the theme ever ships and gets adopted, the layering is:

1. PicoCSS base.
2. Shared theme.
3. Renderer-local layer (site-specific only).

Renderer-local CSS never overrides theme tokens or theme component
styles.
It only adds.
If something needs overriding, that is a signal the override should move
to the theme.

Until the shared theme ships, layers 2 and 3 collapse into the in-repo
CSS, but the cascade discipline applies all the same.

## Shared theme

retro-theme is the shared theme repository.

- It is created by comparing Galleria's CSS with this site's and deciding
  which rules both use.
- It gets its own repository and its own address.
- It serves stylesheets named by their contents.
  - Each site states exactly which names it uses.
- Until then, this site's CSS lives in this repository.

## Coordination contract

When retro-theme is created, the two sites coordinate with it on these
points:

- Component inventory.
  - What styled things the site needs: page chrome, post layouts,
    list pages, identity, supporting elements.
- Class naming.
  - BEM, kebab-case, when semantic HTML alone suffices versus when a
    class is needed.
- micro-formats interaction.
  - Which micro-formats classes the renderer produces.
  - How styling hooks on them (see above).
- Custom property names.
  - The token namespace the renderer references in any renderer-local
    CSS.
- Layering rule.
  - Theme is base, renderer adds.
  - Renderer never overrides theme tokens or component styles.

This renderer brings these positions to the coordination.
Until coordination happens, the in-repo CSS embodies these positions
already.
