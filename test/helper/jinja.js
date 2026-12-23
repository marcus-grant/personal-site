/*
 * Runs a Jinja2 template through uv, pinned to the Jinja2 version the
 * shared partials must render under.
 * Author: Marcus Grant
 * Created: 2026-12-22
 * License: AGPL-3.0-or-later
 */

import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

/** The Jinja2 version the shared partials are checked against. */
const JINJA2 = 'jinja2==3.1.6';

// Resolved from this module, so callers may chdir into a temp tree.
const script = fileURLToPath(new URL('./render_jinja.py', import.meta.url));

/**
 * Renders a template under Jinja2 with autoescape on, through
 * `uv run --with jinja2==3.1.6 python -I`.
 * @param {string} dir Directory the template is loaded from.
 * @param {string} name Template name within dir.
 * @param {object} context Render context, passed as JSON.
 * @param {object} [options] Runner options.
 * @param {string} [options.command] The uv executable; for tests.
 * @returns {string} The rendered output, unchanged.
 * @throws {Error} Naming uv when it is not found, or carrying Python's
 * error output when the render fails.
 */
export function renderJinja(dir, name, context, { command = 'uv' } = {}) {
  const result = spawnSync(
    command,
    ['run', '--with', JINJA2, 'python', '-I', script, dir, name],
    { input: JSON.stringify(context), encoding: 'utf8' },
  );

  if (result.error) {
    if ('code' in result.error && result.error.code === 'ENOENT') {
      throw new Error(
        `uv is required to render Jinja2 templates but was not found: ${command}`,
      );
    }
    throw result.error;
  }

  if (result.status !== 0) {
    throw new Error(
      `Jinja2 render of ${name} failed (exit ${result.status}):\n${result.stderr}`,
    );
  }

  return result.stdout;
}
