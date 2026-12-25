# Contributing to personal-site

This document is the canonical statement of how work is done in this
repository.
It covers how changes are planned, tested, committed, and documented.
It is the source of truth for these conventions.
Other documents point here rather than restating them.
That keeps the rules in one place so they do not drift.

How a change is verified before it is submitted lives in `doc/QA.md`.
This document gives an overview of that process and does not restate it.

personal-site is one component of a wider ecosystem.
It is a renderer.
It reads markdown content from `CONTENT_PATH` and a list of galleries from
`GALLERY_INDEX_PATH`.
It builds static HTML into `_site/`.
Staging content, writing that list and deploying the output belong to a
separate project.
See "Boundaries" below.

## Security

This is the golden rule of this repository.
It sits above every other rule in this document.

Never read shell environment variables.
Reading the environment risks leaking a secret into logs, command
output, a commit, or a generated file.
Recovering from such a leak means rotating live credentials.
That is slow, disruptive, and entirely avoidable.
A leak into a transcript or a log is still a leak.

No contribution requires reading the environment.
The only exceptions are `CONTENT_PATH` and `GALLERY_INDEX_PATH`.
Each applies only when the maintainer names it for a specific task.
An example is pointing a build at a content checkout.

- Never enumerate the environment.
- Never read a variable the maintainer has not named.
- Never echo one whose value is not a path.

The same rule covers files.
Never read `.env` or any other file that may hold a credential.
Never grep across such files, even to look for a single path or value.
When a task needs something from one, ask the maintainer to report it.

## Ways of working

Every change moves through the same path.
That path is plan, review, implement, verify, submit.
Three roles participate, whoever fills them.
`doc/QA.md`, "Per-PR review", describes each role in full.

- Developer
  - Writes the plan.
  - Implements it.
  - Commits and pushes, in a repository meeting QA.md's prerequisites.
    - Elsewhere the maintainer commits.
- Reviewer
  - Signs off the plan before any code is written.
  - Runs quality assurance before the change is merged.
- Maintainer
  - Sets direction and merges.
  - Makes some commits by hand.

Plan-first is the rule.
No implementation begins before the plan is reviewed and signed off.
The plan is also the baseline that review grades against.
The effort spent making it precise is repaid at review time.

### Which workflow is in use

Every change is reviewed per PR.
`doc/QA.md`, "Per-PR review", describes the workflow.

The plan-first rule applies throughout.
So do the pre-commit gate, commit sizing and message format, the style
rules, the documentation discipline, and the manual acceptance run.

## Planning

A change begins as a written plan.
It is an ordered task list precise enough that following it top to
bottom produces the change.
The result must also satisfy the conventions in this document.

A well-formed plan has this shape.

- The first task is branching.
  - Run `git checkout -b <prefix>/<slug>` from the current head.
  - Use one of the branch prefixes below.
- The body is a sequence of spec, test, implement cycles.
  - Group them by behavior rather than by category.
  - Each cycle names the spec it satisfies.
  - It names the test that pins the spec.
  - It names the implementation that makes the test pass.
  - Related cases for one rule stay in one cycle.
  - They verify a single boundary.
    - A reviewer should see them together.
- Known boundaries and traps get a named test.
  - Examples are a post with no tags and a missing published timestamp.
  - Another is a note with no title.
  - A named boundary test lets the plan be evaluated.
  - It is also what review verifies directly.
- The plan cites the spec source each cycle satisfies.
  - The sources are the files in `doc/design/`.
  - They are:
    - `content-contract.md`
    - `gallery-index.md`
    - `architecture.md`
    - `indieweb.md`
    - `css.md`
  - The citation is never a copy of those facts held elsewhere.
- The plan states scope concretely.
  - It names which files change and roughly how much.
  - A later diff that is disproportionate to this signals drift.
- The change closes with two commits by default.
  - A `Doc:` commit covers documentation.
    - It is documentation the work added, changed, or invalidated.
  - A `Pln:` commit then updates `doc/TODO.md` and `CHANGELOG.md`.
  - `CHANGELOG.md` stays at the repository root.
  - Either commit is skipped in only one case.
    - The change touched nothing in its scope.
  - Both are the default, so their absence should be deliberate.
  - The `Pln:` commit is last, leaving the change ready to submit.

A planned change recorded in `doc/TODO.md` takes the same shape.
It has a branch-named section and a short framing of the work.
It has an ordered task list that opens with the branch task.
The cycles run through the middle.
The list closes with the `Doc` and `Pln` commits described above.
A reader should be able to execute the section without reconstructing
the plan.

### Two signals a plan has the wrong units

A plan whose cycles all land in one function is wrong about its units.
Decompose before writing tests.
Three units get three small helpers.
One unit grows a helper stack serving unrelated cases.
Getting this wrong is paid twice.
The tests are restructured, and then the code they pin.

A parameter that only selects between behaviors is two functions.
A flag that switches the shape of the output is the usual case.
Widening the parameter compounds the churn.
Split the function instead, and share the common part in a helper.

## Test-driven development

Test-driven development is the default discipline for any change that
alters behavior.
The test runner is `node:test`, Node's built-in runner.
Tests live in `test/` at the project root, named `*.test.js`.

At the keyboard the rhythm is red, green, refactor.
Write a failing test.
Run it and see it fail before any implementation.
Then make it pass, and improve the code with the test still green.
This is a working rhythm, not a commit boundary.
A single commit may contain several closely related cycles.
They must form one coherent piece of work.

Build one behavior at a time, in small steps with clear logical breaks.
Run the relevant tests immediately after each testable addition.
Broken code is never committed.
Every commit leaves the suite green.

Before writing tests, know what already exists.
Read the neighboring test files in `test/`.
Note what they group together and what setup they share.
Find the shared helper modules and the builders for the objects under
test.
Helpers are centralized so they can be reused.
A test that rebuilds a helper's work inline is a duplicate that drifts.
This costs a couple of minutes.
It is the difference between adding to the suite and growing a parallel
one beside it.

Run the suite with:

    just test

The suite needs the tools listed in `usage/build.md`, "Requirements".
A missing tool fails the suite; its tests are never skipped.

### Front-end work

Templates, stylesheets, and client-side scripts get the same discipline
with narrower ambition.
Deterministic logic they use is test-driven in full.
That includes filters, shortcodes, data files, and permalink
computation.

Pin what carries meaning and would break silently if it changed.

- Microformats classes and attributes.
  - Examples are:
    - `h-entry`
    - `e-content`
    - `dt-published`
    - `u-url`
    - `p-author`
    - `u-syndication`
    - `h-card`
- `rel="me"` links.
- Links pointing at the intended URL.
- The ordering of rendered items.

Structural assertions parse built pages with linkedom.
See `test/page/home.test.js` for the pattern.

Do not pin what is merely visual.
Exact pixel values, color literals, spacing, and font choices change
often.
Asserting them produces tests that fail on every design tweak without
catching a defect.
The suite says the structure is right.
A human eye says it looks right.

Every change to styling, layout, or markup gets a visual review.
`doc/QA.md`, "Visual review", says when and how.
The manual acceptance run in `doc/QA.md` describes what is checked.

### Shared partials

A partial is shared when it lives in `src/_include/shared/`.
A shared partial must render identically under Nunjucks and Jinja2.
`design/architecture.md` says why they exist.

The cross-engine conformance test is the contract.
It is `test/include/shared.test.js`.
What it exercises defines the allowed syntax, filters and names.

- It renders each shared partial under both engines and compares.
- Each shared partial needs a case in the fixture.
  - The fixture is `test/fixture/shared/context.json`.
  - The test fails for a partial without a case.
- The escaped double quote is a known, allowed difference.
  - `design/architecture.md` records it.
  - The test rewrites it before comparing.

This subset is guidance for staying inside the contract.
The test decides.

- No dict iteration.
  - Pass lists of plain objects with string or integer fields.
- Test emptiness with `| length`.
  - Nunjucks treats an empty list as true.
- No method calls, such as `.items()` or `.get()`.
- No `with` and no extensions.
- Filters only from the set both engines ship:
  - `escape`, `safe`, `default`, `length`, `join`
  - `lower`, `upper`, `trim`, `replace`
- Comments are `{# #}`, the header block included.

Shared material is written so that moving it to its own repository
later is a move, not a rewrite.

- It lives in one bounded shared directory.
  - It reaches into no project data, paths or globals.
- Everything a partial shows arrives as explicit parameters.
  - Each partial reads one input object, named after its block.
  - The layout that includes it builds the object.
- CSS components read only semantic tokens.

## Commits and branches

### The pre-commit quality gate

Before every commit, all applicable checks must pass, in this order.

1. `npx eslint .`
2. `npx tsc -p jsconfig.json --noEmit`
3. `node --test 'test/**/*.test.js'`

This list is the definition of the gate.
The `just check` recipe wraps it.
A change to this list requires the same change to the recipe.

Run `just check` before every commit.
Run a focused file with `node --test test/<file>.test.js` during
development.
Always run the full suite before committing.

### Commit hooks

Two tracked hooks in `script/hook/` guard every commit.
Activate them in a fresh clone with:

    just setup

- `pre-commit` refuses commits on main.
  - On any other branch it runs `just check`, and refuses if that fails.
  - It checks the working tree, not only what is staged.
- `commit-msg` enforces the message format below.

`script/check-message <base>` runs `commit-msg` on every commit that
HEAD adds to the base, except merges.
CI runs it against `origin/main`.

### Commit sizing

Group commits by logical coherence.
A commit is a self-contained unit of related work that leaves the tree
green.

Sizes below are guidelines, not gates.

- A code commit around 300 lines is a soft ceiling.
  - Going well past it usually means the work was divided badly.
  - Staying under it is normal and is not a target to pad toward.
- Roughly two to eight commits per change.
  - Added complexity can justify exceeding this.

A coherent, slightly larger unit is better than fragmenting one
behavior across many tiny commits.

### Commit message format

- Title: at most 50 characters including the prefix.
- Title starts with a capital letter or a digit.
  - This applies after the prefix and colon.
- Body: lines at most 72 characters.
  - It uses "-" bullets with nested detail.
- Even-spaced indentation on every body line.
  - No wrapped continuation lines.
  - No soft wrapping.
- No signature block.
  - No emoji, links, or co-authored-by lines.

Commit prefixes:

- `Pln:` planning and task tracker updates
- `Ft:` new feature or capability
- `Fix:` bug fix
- `Ref:` pure refactor, no new behavior
- `Doc:` documentation
- `Chr:` chore and maintenance
- `Tst:` test-only changes

### Branch names

Branches use a lowercase prefix, a slash, and a kebab-case slug.
The prefixes are `pln/`, `ft/`, `fix/`, `ref/`, `doc/`, `chr/`, `tst/`.
Examples are `ft/base-layout` and `ft/asset-hash`.
Refer to other work by branch name, never by an ordinal position.
An ordinal loses meaning when the sequence shifts.

## Boundaries

The renderer only consumes `CONTENT_PATH` and `GALLERY_INDEX_PATH`.
It mounts the content checkout internally, as `src/content`.
`src/content` points outside the repository, so nothing is ever written
through it.
See `design/architecture.md` for the mechanism.
The gallery index is only read; see `design/gallery-index.md`.
Staging content, writing the gallery index and deploying belong to marcustack.
Its repository is <https://github.com/marcus-grant/marcustack>.

- The renderer does not fetch or clone content.
- The renderer does not write the gallery index.
- The renderer does not deploy.
- Work that needs any of these is raised with the maintainer.
  - It is not built here.

## Quality assurance

Quality assurance is a gated, progressive hunt run before a change is
submitted.
Its premise is that the green suite already proves mechanical
correctness.
Review never re-derives that the code works.
Review spends its effort only on what tests cannot catch.
That means a misread spec, a missing but required thing, a false claim,
and a latent trap.
It grades commits against the approved plan, not against the
specification directly.
It starts from the plan and the pushed branch.

Three things block submission.

- The plan is signed off before code is written.
- The QA ladder finds nothing on the rungs that apply.
- Any change with a visible effect has been looked at in a browser.

`doc/QA.md` is the source of truth for how all of this is run.
It is not restated here.
Read it before reviewing.

## Coordinating work across roles

The reviewer is often a coordinator.
The coordinator is a conduit between the developer and the review
standard in these documents.
The developer writes plans, implements, commits and pushes.
The reviewer grades against the plan and runs QA.
The maintainer relays findings and merges.
`doc/QA.md`, "Per-PR review", holds the workflow itself.

### Relay mechanics

- The developer writes each commit message.
  - It follows "Commit message format" above.
- The developer's per-commit reports stay in its session.
- The reviewer verifies each commit by rerunning it.
  - It never grades against the prose alone.
- Shell output moves by relay.
  - The maintainer runs commands and pastes results back.
  - Reviewer requests are targeted.
    - Examples are specific greps and line ranges.
  - They are never "send me the whole file".
- One command per exchange.
  - Multi-command blocks are brace-grouped before the pipe.
  - Never issue a `cd` command.
  - Shell directory state cannot be tracked across the relay.
- Shell commands carry no inline comments.
- Every proposed code or text change is delivered in a fenced block.
  - Its destination is stated adjacent to the fence.
  - That is the file path in backticks.
  - Add enough surrounding context to place it.
  - That is the section name or the exact lines it replaces.
  - A fence with no stated destination is incomplete.
- A fenced block containing an inner code fence uses an outer fence.
  - The outer fence is four or five backticks.
  - Copy and paste then does not break.

### Communication norms

- Terse and direct, one topic at a time.
- Questions are front-loaded.
  - They are never buried in prose.
  - They are never batched.
- A single concrete recommendation, not a menu of options.
- State a correction once and move on.
  - Do not restate a settled call.
- Recalibrate immediately when the maintainer flags drift.
  - Do not re-litigate.
- Escalate a scope change rather than folding it in silently.
- Read the code before making a claim about it.
  - Never infer behavior from a name alone.

## Task runner

`just` is the task runner.
The justfile is the single entry point for all common operations.

- No `make`.
- No `npm` scripts hosting orchestration logic.
- `package.json` `scripts` is used only for npm-native conventions.
  - An example is a `prepare` hook, if needed.
- Cross-cutting commands go in the justfile.

See [`usage/build.md`](./usage/build.md) for the full recipe list.

## Versioning

Strict semantic versioning.

- Major: incompatible changes.
  - Changes to the content contract.
  - Changes to the URL structure.
  - Changes to other Tier 1 contracts.
- Minor: backward-compatible additions.
  - New optional frontmatter fields.
  - New feed types.
  - New template features.
- Patch: bug fixes, content updates, internal refactors.

Versions are git tags in the form `v0.1.0`.
Tagged releases are pushed to the remote with `git push --tags`.

## Changelog

Every release updates `CHANGELOG.md`.

- Format: Keep-A-Changelog conventions.
- Sections: Added, Changed, Deprecated, Removed, Fixed, Security.
- Each entry is a single line where possible.
  - Add a brief explanation if needed.
- The `Unreleased` section accumulates changes until the next tag.

## Licensing

Two licenses across the personal-site ecosystem.

- Renderer code (this repo): AGPL-3.0-or-later.
  - Code is the SSG itself, not the site output.
  - Free reuse with source disclosure on distribution.
  - The network clause extends source disclosure.
    - It covers modified versions offered to users over a network.
  - Commercial use permitted under AGPL terms.
- Content (`personal-site-content`): CC BY-NC 4.0.
  - Attribution required.
  - No commercial use without explicit consent.
  - The intent is free to take what you like with attribution.
  - No monetizing.
  - It is encoded in a standard license.

The stored Pico CSS in `vendor/pico/` keeps its own MIT licence, in the
file beside it.

See `LICENSE` at the repo root for the canonical text.

## Style and formatting

These rules apply to all text in the repository.
That covers code, comments, docs, and commit messages.

- ASCII only.
  - No em dashes, no arrows, no emoji, no decorative Unicode.
  - No smart quotes or smart punctuation.
  - Where a sentence wants an em dash:
    - End the sentence and start another.
  - The stored Pico files in `vendor/pico/` are the exception.
    - They stay as released.
- Line length depends on context.
  - Commit body lines at most 72 characters.
  - Prose and documentation lines at most 79 characters.
- In prose, sentence-ending punctuation is followed by a newline.
  - A sentence longer than the limit breaks at a natural point.
  - Natural points are between phrases or at a comma.
- Prose is never reworded to fit the limit.
  - Wrap, never reword.
- Singular directory and field names by default.
  - `doc/` not `docs/`.
  - `test/` not `tests/`.
  - `asset/` not `assets/`.
  - `script/` not `scripts/`.
  - `tag` not `tags`, and `syndication` not `syndications`.
  - A plural is used only where it is genuinely more natural.

Code conventions:

- Match the patterns and formatting of neighboring files.
  - There is no separate formatter.
  - The linter's style rules play that role.
- Verify a dependency is declared in `package.json` before using it.
- `eslint.config.js` holds the exact lint settings.
  - The base is the neostandard preset, with semicolons enforced.
  - Trailing commas are required in multi-line literals and calls.
    - An addition then changes one line in a diff, not two.
  - Named functions take no space before their parentheses.
  - `npx eslint --fix` applies most style rules automatically.
- Exported functions carry a `/** */` JSDoc block.
  - It has `@param` for each parameter and `@returns`.
  - It has `@throws` when the function throws.
  - The linter enforces this on exported functions.
- Leave it better.
  - Any function a change touches gets JSDoc if it lacks one.
  - This includes functions that are not exported.
  - A mechanical sweep does not count as touching a function.
    - Examples are quote or formatting changes across a file.
  - It is checked in review, since the linter covers only exports.
- Blank lines separate the logical steps of a function.
  - A value computed only for the next statement sits directly against it.
  - No blank line separates the two.
  - No linter rule expresses this, so it is checked in review.
- Strict type checking covers every JavaScript file, new ones included.
  - `jsconfig.json` holds the settings, which editors read too.
  - Types are written as JSDoc.
  - It is part of the pre-commit quality gate.
- The only exceptions are three files that call Eleventy directly.
  - Eleventy 3 ships no type declarations.
  - Each turns checking off with a comment below its header block.
    - Leaving them out in `jsconfig.json` would not work.
    - Checked tests import them, and the check follows imports.
  - `test/script/typecheck.test.js` holds the list and enforces it.
    - It also refuses comments that silence single errors elsewhere.
  - Adding an exemption is the maintainer's decision.
  - The exemptions are revisited when a stable Eleventy ships types.
- New code avoids calling Eleventy directly, so that it stays checked.
  - Logic goes in modules under `config/`.
  - Page tests build through `test/helper/site.js`.

## File headers

Every new source and test file opens with a header block.
The header is the first thing in the file.
A shebang stays on line 1, ahead of the header.

The header holds these lines, in this order.

1. A short description of the file.
2. `Author: Marcus Grant`
3. `Created: YYYY-MM-DD`
4. `License: AGPL-3.0-or-later`
5. A dated `Revised: YYYY-MM-DD` line, added on significant revisions.

Dates are ISO 8601.

JavaScript uses a block comment:

```js
/*
 * Brief description of the module.
 * Author: Marcus Grant
 * Created: YYYY-MM-DD
 * License: AGPL-3.0-or-later
 */
```

Shell uses `#` lines after the shebang:

```sh
#!/usr/bin/env bash
# Brief description of the script.
# Author: Marcus Grant
# Created: YYYY-MM-DD
# License: AGPL-3.0-or-later
```

Python puts the header inside the module docstring, after the shebang.
See `script/hook/commit-msg` for an example.

A markdown page puts the header inside its front matter, as `#` lines.
The front matter has to come first in the file.
See `src/page/about.md` for an example.

A stylesheet holding rule blocks copied from another project adds an
origin line; see `design/brennan-day.md`.

## Documentation discipline

### Single source of truth

A fact lives in exactly one place.

The content contract lives only in `doc/design/content-contract.md`.
Never copy a schema, a field list, or a set of semantics elsewhere.
A copy alongside the canonical statement drifts apart silently.
Point at the canonical document instead.

Other facts the renderer owns live in one document each under `doc/`.
Do not restate them elsewhere.

### Documentation hierarchy

Every document is reachable from the root README through a chain of
links.
The top-level README gives the overview and links into `doc/README.md`.
Each directory has a README acting as its index.
A document links to peers at its own level.
It may also link to a subdirectory README one level down, never deeper.
No document is an orphan.

Each topic gets its own file.

- Every design topic gets a file in `doc/design/`.
- Every usage topic gets a file in `doc/usage/`.
- Related projects live in `doc/design/README.md`.
  - Each is listed with its status: exists, planned, or deferred.

### Writing for readers

Documentation is written for a developer reading it cold.
That developer has no knowledge of how it was produced.
Never reference conversations, sessions, or any structure that exists
only because work was split across them.
This applies to every document, README, design note, and code comment.

### Maintaining state during a change

`doc/TODO.md` and `CHANGELOG.md` are maintained throughout.
They are treated as append-and-prune.
Do not read either file end to end to make an edit.
Find the section with `grep -n`, view a few lines around it, and edit
surgically.

Where the CHANGELOG entry is written depends on the change's span.
A change spanning many days appends one concise line after each commit.
The lines go under the `Unreleased` section.
The record then survives the work stopping mid-change.
The final commit consolidates those lines into one summary block.
It deletes the granular ones.

A change completed in one sitting skips the running lines.
It writes its CHANGELOG entry once, in the final commit.
Writing lines only to delete them in the same sitting is churn, not a
record.

The final commit deletes completed task lines from `doc/TODO.md`.
It does not mark them done.
The CHANGELOG is the record of what was done.
TODO is the record of what remains.
