# Quality assurance in personal-site

This document is the source of truth for how a change is verified
before it is submitted.
`doc/CONTRIBUTE.md` holds the conventions a change must satisfy.
They cover how it is planned, tested, committed, and documented.
This document holds how those claims are checked.
It does not restate them.
Read that document first.

Quality assurance is a gated, progressive hunt.
Its premise is that the green suite already proves mechanical
correctness.
Review never re-derives that the code works.
Review spends its effort only on what tests cannot catch.
That means a misread spec, a missing but required thing, a false claim,
and a latent trap.

Review grades commits against the approved plan, not against the
specification directly.
The plan is what was agreed.
The specification is what the plan claimed to satisfy.
Reopening that during review turns a check into a redesign.
Review starts from the author's summary, before any repository read.

## The author's summary

After each commit the author reports five things.

- The commit subject.
- One sentence of what changed.
- Pass or fail.
- A `git diff --stat`.
- Red-phase evidence.
  - These are the failing summary lines of each test cycle.
  - They are run before any implementation.

A test that passes before its implementation exists proves nothing about
that implementation.
The author stops and reports it rather than carrying on.

No diff, no plan restatement, and no other test output unless asked.

The stat is required, because scope drift is invisible in prose.
A one-line change that touched four hundred lines shows up only as a
number.

The author escalates to full detail unprompted on any of these.

- A test failure.
- Scope expanding beyond the plan.
- Documentation found to contradict the code.
- An ambiguous contract or field-mapping question.

## The ladder

The checks run cheapest first.
Each rung runs only when its failure is possible for this change.
That is read for free from the plan and the summary.
A rung that cannot fail here is skipped, not performed for form.
When the cheap rungs come back clean and no expensive rung applies, the
hunt short-circuits and the change is signed off.

- Summary against plan: does it describe doing what was approved?
  - Watch for overclaims.
    - Examples are "complete", "all", or a specific count.
  - Watch for scope beyond the plan.
- Scope, from the stat: only the expected files?
  - Is the size proportionate to the plan?
  - A disproportionate diff is stopped and flagged.
    - This happens before any content is read.
- Signatures, by targeted diff or grep rather than reading whole files.
  - Is the substantive change the one that was specified?
- Claims against ground truth.
  - Run only when the summary makes a falsifiable claim.
  - Examples are a count, an "all", or a "complete".
  - Verify the claim against the repository, not the prose.
- Completeness.
  - Run only when the change contributes to a defined set.
  - It applies when the tests discover the members dynamically.
  - A missing required member then raises no failure.
  - Check the set against its inventory.
- Trap reasoning.
  - Run only when the change touches correctness-bearing logic.
  - It looks for failure classes a passing suite does not exercise.
  - Examples are vacuous conditions and boundary inputs.
  - Others are:
    - One defect producing many errors.
    - Misattributed errors.

## The probe kit

A few load-bearing reads confirm that tests assert what was intended.
About fifteen lines in total is enough.
Derive the targets from the plan.
The plan names the new symbol, the removed token, and the assertions it
promised.

- Grep `assert` in the changed test files.
  - Read the assertions themselves, not just the test names.
  - This catches an assertion that a good name hides.
  - Such an assertion verifies little.
- Grep the source for the removed or old token.
  - It confirms the migration is complete.
  - It confirms any trap pattern is gone.
  - Empty output is the proof.
- Grep `test/` for the newly introduced symbol.
  - It confirms a test exercises the symbol.
  - Otherwise it may be defined and never called.
- Grep the changed test files for hardcoded literals in assertions.
  - Look particularly at numbers and format strings.
  - A literal the test does not care about:
    - It often stands in for a configuration line not yet written.
  - An example is a test asserting 50.
    - The 50 stands in for the configured feed length.
  - Not every literal is one, but the pattern is worth a look.

Use `grep -I --include='*.js'` for JavaScript.
Add `--include='*.njk'` when the change is in templates.
Widen the include further for stylesheets or scripts.
Exclude generated and vendored trees so they do not muddy the results.
Those are `node_modules/` and `_site/`.

These greps confirm the tests assert the right thing for the cases they
name.
That is their ceiling.
Extending confidence past the cases the author chose requires
independent ground truth.
That means a real content checkout or a value computed by something
other than the implementation under test.

## Deleting a rung

The strongest check is one that no longer needs a reviewer.
When a failure mode recurs, push it into a suite assertion.
It then goes red on its own instead of costing a review pass.

For example, assert that every rendered article carries an `h-entry`
root and a `u-url` link.
A regression can then never pass silently.
A recurring manual check is a missing test.

## Per-commit sign-off on fragile changes

Most changes are signed off as a unit.

A dependency-ordered change has commits that are preconditions for one
another.
It is signed off per commit instead.
The rhythm is:

1. Plan the one commit.
2. Sign off.
3. Implement.
4. Summarize.
5. Sign off.
6. Commit.
7. Plan the next.

Binding a template to a content-contract field has this shape.
So does a layout cutover spanning data, template, and tests.
The per-commit rhythm prevents an out-of-order change that breaks an
intermediate tree.

Where such an ordering exists, encode it in the `doc/TODO.md` section
for that change.
State the reason each step precedes the next.

## The manual acceptance run

The green suite proves mechanical correctness on small inputs.
It does not prove the site behaves on real content.
It says nothing at all about how the result looks.
Both gaps matter here, because this project's output is rendered pages.

### On real data

This applies once reading `CONTENT_PATH` is wired up.

For changes that touch the end-to-end path, the maintainer runs the
build on a real content checkout before the final sign-off.
The command is `just build`, with `CONTENT_PATH` pointing at the
checkout.
Then inspect `_site/` for what small inputs cannot show.

- No broken links.
- No missing pages.
- Every published piece of content is present in the output.
- No URLs that break the content contract.

The last of those matters most here.
URLs are public and permanent.
A URL that quietly changes shape is a defect a green suite will happily
report as a pass.

### In a browser

Any change with a visible effect gets looked at in a browser before the
change is submitted.
Markup and stylesheet diffs are a poor instrument for judging whether a
layout holds together.
They also cannot show whether a page reads well on a narrow screen.

State in the submission that this run happened and what was observed.
"Looked right" is not an observation.
Name what was checked.

## The reviewer's own analysis is not exempt

The same standard the reviewer applies to the author's claims applies
to the reviewer's own reasoning.

A hazard the reviewer infers is a claim, not a finding.
Examples are a contract collision, a missing dependency, or an ordering
risk.
It stays a claim until it is checked against the code or the contract
document.
Do not escalate an inferred hazard to the maintainer as a decision
before reading the source that would confirm or dismiss it.
If the specification or the code already answers a question, read it.
Do not ask the maintainer.
The maintainer's time is spent only on genuine direction calls.
It is not spent on questions the repository already answers.

When the reviewer is wrong, the correction is stated plainly once.
For example: "that was wrong; it is X".
Then the analysis moves on.
A corrected position is not restated as though it were the original
position.
The same fact is not re-explained in varying forms.
Both make a review impossible to track.

## Sign-off

The reviewer signs off a change or returns it.
A change is signed off when all of the following hold.

- Its commits match the plan.
- Its scope is contained and proportionate.
- Every falsifiable claim checks against ground truth.
- The applicable trap and completeness rungs found nothing.
- `just check` passes on the final tree.
- The browser run has happened for any visible change.
  - What it observed has been stated.
- The manual acceptance run on real data has happened where it applies.
  - What it observed has been stated.

Open items go back as specific, surgical requests.
They are never a direction to start over.
A plan that is not ready goes back with specific changes.

A sign-off with conditions is not a sign-off.
If a condition remains, the change is returned.

Approval belongs to the maintainer alone.
A reviewer's sign-off is a recommendation to the maintainer.
It never merges or commits anything.

## Per-PR review

A development session builds a whole PR with few interruptions.
A reviewer session reviews it once the commits are pushed.
Open: whether this replaces per-commit review or is chosen per PR.

### Roles

- The maintainer decides scope, can stop a run, approves and merges.
- The developer is a Claude Code session on the maintainer's machine.
  - It plans, implements, commits and pushes the PR's commits.
- The reviewer is a separate session.
  - It shapes the PR, helps brief the developer, and reviews.
  - It reads CONTRIBUTE.md and this document before anything else.

### Repository prerequisites

A repository uses this workflow only when all of these hold.

- `just setup` activates the tracked hooks through `core.hooksPath`.
- A commit-msg hook validates every message against CONTRIBUTE.md.
- A pre-commit hook runs `just check`, so a red commit cannot be made.
- `.claude/settings.json` denies hook bypasses to the developer.
  - `git commit --no-verify` and `git commit -n`.
  - Any per-command override of `core.hooksPath`.
- CI on every PR runs `just check` and validates every commit message.
  - Only this layer cannot be bypassed locally.

### Before the run

- The reviewer shapes the PR as ordered commits with a spec for each.
- The developer plans every commit in one plan.
- The reviewer reviews the plan in one pass and returns or signs off.
- The developer checks that the hooks are active before any commit.
  - If they are not, it stops and reports.

### The run

- Each commit follows red, green, refactor.
- The developer writes each message to CONTRIBUTE.md's format.
- It commits on the feature branch and pushes, one commit at a time.
- It opens the PR as a draft with its first push.
- After each commit it posts that commit's report as a PR comment.
  - Subject, one sentence of what changed, pass or fail.
  - The diff stat.
  - The red phase: the tests that failed before the implementation.
- It stops, comments and waits on any escalation trigger.
  - A test failure it cannot resolve within the plan.
  - Scope beyond the plan.
  - Docs contradicting the code.
  - An ambiguous contract question.
- It never:
  - force-pushes or rewrites pushed history,
  - commits to main,
  - bypasses a hook,
  - reads credentials or environment secrets,
  - writes through a path that leaves the repository.

### Review

- The reviewer reads the PR comments and clones the pushed branch.
- It reviews each commit on the ladder (see "The ladder").
  - The commit message wording is part of the review.
- It reproduces each red phase when it has a shell.
  - The commit's tests run against its parent's code must fail.
  - A commit whose tests pass there is flagged.
- Findings become follow-up `Fix:` or `Ref:` commits on the branch.
  - The reviewer briefs them; the developer makes them.
- Visual review of markup changes happens after the last commit.
  - The maintainer views the pages, from another device if needed.
    - See "Viewing the dev server from another device" in usage/build.md.
  - When the maintainer has no route to the dev server, the reviewer
    builds the branch and sends screenshots of the changed pages.
  - Its revisions land as follow-up commits too.

### Approval

- The reviewer reports that the branch is signed off or returned.
  - It never says approved.
- The maintainer marks the PR ready, approves and merges.

### Stopping a run

- The maintainer interrupts the developer session at any point.
- Pushed commits stay and are fixed forward.
- Only the maintainer may reset or force-push a feature branch.
