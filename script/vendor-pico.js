/*
 * Stores one release of Pico CSS in vendor/pico, with its version and
 * the code of its stylesheet.
 * The build and the tests read the stored files and never run this.
 * Author: Marcus Grant
 * Created: 2026-12-25
 * License: AGPL-3.0-or-later
 */

import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { fileCode } from '../config/b3c32.js';

const REGISTRY = 'https://registry.npmjs.org/';

/** The files taken from the package, as the tarball names them. */
const MEMBERS = ['package/css/pico.min.css', 'package/LICENSE.md'];

const vendor = fileURLToPath(new URL('../vendor/', import.meta.url));

/**
 * Downloads a file from the registry.
 * @param {string} url Address of the file.
 * @returns {Promise<Buffer>} Its contents.
 * @throws {Error} When the address is outside the registry or does not
 * answer with success.
 */
async function download(url) {
  if (!url.startsWith(REGISTRY)) {
    throw new Error(`Refusing to download from outside ${REGISTRY}: ${url}`);
  }

  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`${url} answered ${response.status}`);
  }

  return Buffer.from(await response.arrayBuffer());
}

/**
 * Downloads a release of Pico and checks it against the registry's
 * integrity value.
 * @param {string} version The release.
 * @returns {Promise<Buffer>} The package tarball.
 * @throws {Error} When a download fails or the integrity differs.
 */
async function fetchPackage(version) {
  const metadata = await download(`${REGISTRY}@picocss/pico/${version}`);
  const { tarball, integrity } = JSON.parse(metadata.toString()).dist;

  const archive = await download(tarball);
  const digest = createHash('sha512').update(archive).digest('base64');
  if (`sha512-${digest}` !== integrity) {
    throw new Error(`Integrity of ${tarball} differs from the registry's`);
  }

  return archive;
}

/**
 * Builds the directory to store, from a checked package.
 * @param {Buffer} archive The package tarball.
 * @param {string} version The release.
 * @param {string} work Empty directory to build in.
 * @returns {string} The finished directory, inside work.
 * @throws {Error} When a member cannot be extracted or the code cannot
 * be computed.
 */
function stage(archive, version, work) {
  const tarball = path.join(work, 'pico.tgz');
  fs.writeFileSync(tarball, archive);
  execFileSync('tar', ['-xzf', tarball, '-C', work, ...MEMBERS]);

  const staged = path.join(work, 'pico');
  fs.mkdirSync(staged);
  for (const member of MEMBERS) {
    const file = path.join(staged, path.basename(member));
    fs.renameSync(path.join(work, member), file);
  }

  const code = fileCode(path.join(staged, 'pico.min.css'));
  fs.writeFileSync(
    path.join(staged, 'pico.json'),
    `${JSON.stringify({ version, code }, null, 2)}\n`,
  );
  return staged;
}

/**
 * Moves a directory into the place of another, which is put back if the
 * move fails.
 * @param {string} next Directory to move.
 * @param {string} target Where it goes.
 * @param {string} aside Where the directory already there is kept.
 * @returns {void}
 * @throws {Error} When a directory cannot be moved.
 */
function replaceDirectory(next, target, aside) {
  const existed = fs.existsSync(target);
  if (existed) fs.renameSync(target, aside);

  try {
    fs.renameSync(next, target);
  } catch (error) {
    if (existed) fs.renameSync(aside, target);
    throw error;
  }
}

/**
 * Stores a release of Pico in vendor/pico.
 * Everything that can fail happens in a scratch directory first.
 * @param {string | undefined} version The release, as X.Y.Z.
 * @returns {Promise<void>} Settles when the files are stored.
 * @throws {Error} When the version is malformed or any step fails.
 */
async function main(version) {
  if (!version || !/^\d+\.\d+\.\d+$/.test(version)) {
    throw new Error(`Not an X.Y.Z version: ${version}`);
  }
  const archive = await fetchPackage(version);

  fs.mkdirSync(vendor, { recursive: true });
  const work = fs.mkdtempSync(path.join(vendor, '.pico-'));
  try {
    const staged = stage(archive, version, work);
    replaceDirectory(
      staged,
      path.join(vendor, 'pico'),
      path.join(work, 'old'),
    );
  } finally {
    fs.rmSync(work, { recursive: true, force: true });
  }
}

await main(process.argv[2]);
