"""
Renders one Jinja2 template for the shared-partial conformance test.
Author: Marcus Grant
Created: 2026-12-22
License: AGPL-3.0-or-later

Usage: render_jinja.py <template-dir> <template-name>
The render context is read as JSON from stdin.
The rendered output is written to stdout, unchanged.

Autoescape is on, matching the Nunjucks default Eleventy keeps.
The final newline is kept, as Nunjucks keeps it.
"""

import json
import sys

import jinja2


def main(argv):
    """Render the template named in argv with the stdin JSON context."""
    if len(argv) != 3:
        sys.stderr.write("usage: render_jinja.py <template-dir> <name>\n")
        return 2

    template_dir, name = argv[1], argv[2]
    context = json.load(sys.stdin)
    env = jinja2.Environment(
        loader=jinja2.FileSystemLoader(template_dir),
        autoescape=True,
        keep_trailing_newline=True,
    )
    sys.stdout.write(env.get_template(name).render(context))
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv))
