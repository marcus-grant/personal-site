/*
 * Temporary git repositories for tests of the tracked hooks, the setup
 * recipe and the commit the build reads.
 * Author: Marcus Grant
 * Created: 2026-12-23
 * License: AGPL-3.0-or-later
 * Revised: 2026-12-25
 */

import { execFileSync, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const project = fileURLToPath(new URL('../../', import.meta.url));

/** The tracked hook directory of this project. */
export const HOOK_DIR = path.join(project, 'script/hook');

/** The justfile of this project. */
export const JUSTFILE = path.join(project, 'justfile');

// Git sets these for hooks, and this suite runs inside one.
// Left in place, they would aim a test's git at the real repository.
const localVars = execFileSync('git', ['rev-parse', '--local-env-vars'], {
  encoding: 'utf8',
}).trim().split('\n');

const isolation = [
  ...localVars.flatMap((name) => ['-u', name]),
  'GIT_CONFIG_GLOBAL=/dev/null',
  'GIT_CONFIG_NOSYSTEM=1',
];

/**
 * @typedef {object} Repo
 * @property {string} root Temporary directory holding the repository.
 * @property {string} dir Working tree of the repository.
 */

/**
 * Runs a command cut off from any outer repository and from the user's
 * and the system's git config.
 * @param {string} cwd Directory to run in.
 * @param {string[]} command The command and its arguments.
 * @param {string[]} [assignments] NAME=value pairs set for the command.
 * @returns {import('node:child_process').SpawnSyncReturns<string>} The
 * finished process.
 * @throws {Error} When the command cannot be started.
 */
export function run(cwd, command, assignments = []) {
  const result = spawnSync(
    'env',
    [...isolation, ...assignments, ...command],
    { cwd, encoding: 'utf8' },
  );

  if (result.error) throw result.error;
  return result;
}

/**
 * Runs git in a repository and requires it to succeed.
 * @param {Repo} repo Repository to run in.
 * @param {...string} args Arguments for git.
 * @returns {string} Trimmed standard output.
 * @throws {Error} Carrying git's error output when it fails.
 */
export function git(repo, ...args) {
  const result = run(repo.dir, ['git', ...args]);

  if (result.status !== 0) {
    throw new Error(`git ${args.join(' ')} failed:\n${result.stderr}`);
  }
  return result.stdout.trim();
}

/**
 * Makes a directory a repository on main with one empty commit and no
 * hooks.
 * @param {Repo} repo Repository to create; its directory must exist.
 * @throws {Error} When git fails.
 */
export function initRepo(repo) {
  git(repo, 'init', '--quiet', '--template=', '--initial-branch=main');
  git(repo, 'config', 'user.name', 'Test');
  git(repo, 'config', 'user.email', 'test@example.invalid');
  git(repo, 'commit', '--quiet', '--allow-empty', '-m', 'Tst: Seed');
}

/**
 * Creates a repository on main with one empty commit and no hooks.
 * @returns {Repo} The new repository.
 */
export function makeRepo() {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'repo-'));
  const repo = { root, dir: path.join(root, 'repo') };

  fs.mkdirSync(repo.dir);
  initRepo(repo);
  return repo;
}

/**
 * Deletes a repository made by makeRepo.
 * @param {Repo} repo Repository to delete.
 */
export function removeRepo(repo) {
  fs.rmSync(repo.root, { recursive: true, force: true });
}
