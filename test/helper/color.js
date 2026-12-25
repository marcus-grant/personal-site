/*
 * Finds the color values written in a stylesheet.
 * Author: Marcus Grant
 * Created: 2026-12-25
 * License: AGPL-3.0-or-later
 */

/** The CSS named colors. */
const NAMED = new Set(`
  aliceblue antiquewhite aqua aquamarine azure beige bisque black
  blanchedalmond blue blueviolet brown burlywood cadetblue chartreuse
  chocolate coral cornflowerblue cornsilk crimson cyan darkblue darkcyan
  darkgoldenrod darkgray darkgreen darkgrey darkkhaki darkmagenta
  darkolivegreen darkorange darkorchid darkred darksalmon darkseagreen
  darkslateblue darkslategray darkslategrey darkturquoise darkviolet
  deeppink deepskyblue dimgray dimgrey dodgerblue firebrick floralwhite
  forestgreen fuchsia gainsboro ghostwhite gold goldenrod gray green
  greenyellow grey honeydew hotpink indianred indigo ivory khaki lavender
  lavenderblush lawngreen lemonchiffon lightblue lightcoral lightcyan
  lightgoldenrodyellow lightgray lightgreen lightgrey lightpink
  lightsalmon lightseagreen lightskyblue lightslategray lightslategrey
  lightsteelblue lightyellow lime limegreen linen magenta maroon
  mediumaquamarine mediumblue mediumorchid mediumpurple mediumseagreen
  mediumslateblue mediumspringgreen mediumturquoise mediumvioletred
  midnightblue mintcream mistyrose moccasin navajowhite navy oldlace olive
  olivedrab orange orangered orchid palegoldenrod palegreen paleturquoise
  palevioletred papayawhip peachpuff peru pink plum powderblue purple
  rebeccapurple red rosybrown royalblue saddlebrown salmon sandybrown
  seagreen seashell sienna silver skyblue slateblue slategray slategrey
  snow springgreen steelblue tan teal thistle tomato turquoise violet
  wheat white whitesmoke yellow yellowgreen
`.trim().split(/\s+/));

/** The functions that write a color. */
const FUNCTIONS = new Set([
  'rgb', 'rgba', 'hsl', 'hsla', 'hwb', 'lab', 'lch', 'oklab', 'oklch',
  'color', 'color-mix', 'contrast-color', 'device-cmyk', 'light-dark',
]);

/** A hex color, a function's name with its parenthesis, or a word. */
const TOKEN = /#[0-9a-f]{3,8}\b|(?<![\w-])[a-z][\w-]*\(?/gi;

/**
 * Reads the values of a stylesheet's declarations.
 * Selectors, property names and at-rule preludes are left out, as are
 * comments, strings, URLs and the names of variables.
 * @param {string} css The stylesheet's text.
 * @returns {string[]} The values, in order.
 */
function values(css) {
  const bare = css
    .replace(/\/\*[^]*?\*\/|"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'/g, ' ')
    .replace(/url\([^)]*\)/gi, ' ');

  // Splitting keeps the delimiters: a chunk before "{" is a prelude.
  const parts = bare.split(/([{};])/);
  return parts.flatMap((part, i) => {
    const colon = part.indexOf(':');
    if (i % 2 || parts[i + 1] === '{' || colon < 0) return [];
    return [part.slice(colon + 1).replace(/--[\w-]+/g, ' ')];
  });
}

/**
 * Tells whether a token writes a color.
 * transparent, currentColor and inherit write none.
 * @param {string} token A token of a declaration's value.
 * @returns {boolean} True for a hex color, a color function or a named
 * color.
 */
function isColor(token) {
  if (token.startsWith('#')) return true;

  const word = token.toLowerCase();
  return word.endsWith('(')
    ? FUNCTIONS.has(word.slice(0, -1))
    : NAMED.has(word);
}

/**
 * Lists the color values a stylesheet writes.
 * @param {string} css The stylesheet's text.
 * @returns {string[]} Each hex color, color function and named color, as
 * written and in order.
 */
export function findColors(css) {
  return values(css)
    .flatMap((value) => value.match(TOKEN) ?? [])
    .filter(isColor);
}
