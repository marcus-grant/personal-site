/*
 * Data for every page in src/page/: the layout, and the address
 * /NAME/, where NAME is the file name without .md.
 * Author: Marcus Grant
 * Created: 2026-12-25
 * License: AGPL-3.0-or-later
 */

import path from 'node:path';

export default {
  layout: 'page.njk',

  /**
   * Computes a page's address.
   * It is a function because markdown runs through no template engine,
   * so a template string here would be used as it stands.
   * @param {{ page: { filePathStem: string } }} data Eleventy data for
   * the page.
   * @returns {string} The address.
   */
  permalink: (data) => `/${path.posix.basename(data.page.filePathStem)}/`,
};
