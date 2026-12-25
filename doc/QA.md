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
Review starts from the plan and the pushed branch.
"Per-PR review" below describes how a change moves from plan to merge.

## The ladder

The checks run cheapest first.
Each rung runs only when its failure is possible for this change.
That is read for free from the plan and the commit messages.
A rung that cannot fail here is skipped, not performed for form.
When the cheap rungs come back clean and no expensive rung applies, the
hunt short-circuits and the change is signed off.

- Commit against plan: does its message describe what was approved?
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
  - Run only when a commit message makes a falsifiable claim.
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
Those are `node_modules/`, `_site/` and `vendor/`.

These greps confirm the tests assert the right thing for the cases they
name.
That is their ceiling.
Extending confidence past the cases the developer chose requires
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
checkout and `GALLERY_INDEX_PATH` at a gallery index.
Without a real index, use `test/fixture/gallery/index.json`.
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

Whoever runs it states that it happened and what was observed.
"Looked right" is not an observation.
Name what was checked.
"Visual review" under "Per-PR review" lists the ways to reach the pages.

## The reviewer's own analysis is not exempt

The same standard the reviewer applies to the developer's claims applies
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

The reviewer reports that a branch is signed off or returned.
It never says approved.
A reviewer's sign-off is a recommendation to the maintainer.
The reviewer never merges or commits anything.

Merging is the approval, and it belongs to the maintainer alone.
There is no separate developer account to approve from.

## Per-PR review

Every change is reviewed per PR.
A developer session builds a whole PR with few interruptions.
A reviewer session reviews it once the commits are pushed.

### Roles

- The maintainer decides scope, can stop a run, and merges.
  - The maintainer opens the PR.
  - The maintainer relays findings from the reviewer to the developer.
  - Some commits the maintainer makes by hand, such as secrets handling.
    - They land inside the PR, like any other commit.
- The developer is a Claude Code session on the maintainer's machine.
  - It plans, implements, commits and pushes the PR's commits.
- The reviewer is a separate session.
  - It shapes the PR and reviews it.
  - It reads CONTRIBUTE.md and this document before anything else.
- A maintainer role for outside contributors comes later.

### Repository prerequisites

A repository meets every one of these before its first per-PR run.

- Branch protection on main, for everyone, the maintainer included.
  - Pull requests are required, and CI must pass.
  - Force-pushes and deletion are blocked.
  - A bad merge is undone with `git revert`, never by rewriting main.
- Tracked hooks, activated by `just setup` through `core.hooksPath`.
  - commit-msg validates the message format.
  - pre-commit runs `just check` and refuses commits on main.
- Claude Code permission rules in the developer's user account.
  - They belong to the account on the machine, not to the repository.
    - `.claude/` is ignored, and never committed.
  - They deny `git commit` with `--no-verify` or `-n`, and `gh`.
  - They stop careless slips.
    - They are not a security boundary, since a session can edit them.
- `gh` stays logged out for that user.
  - A logged-in `gh` could merge a PR as the maintainer.
- CI on GitHub Actions, on every push to any branch except main.
  - It does not wait for a PR.
    - A bad message found late can only be repaired by rewriting history.
  - It runs `just check`.
  - It checks the message of every commit the branch adds, except merges.
  - It stands in for an on-premises Forgejo runner, for now.
  - The suite passes on a clean runner before CI becomes required.
- The enforcement itself is tested.
  - The commit-msg hook rejects a malformed message.
  - A deliberately red change cannot be committed.
  - CI rejects a bad message that got past the local hooks.

### The plan

- The reviewer shapes the PR as ordered commits with a spec for each.
- The developer plans every commit in one plan.
  - Where a commit is a precondition for another, it comes first.
    - The plan states why.
    - Binding a template to a content-contract field has this shape.
    - So does a layout cutover spanning data, template, and tests.
- The plan is approved before real work begins.
  - It may be approved outright or with a small tweak.
- Otherwise the developer asks what to change.
  - It delivers the revision as only the changes to the original plan.
  - It never sends the whole plan again.

### The run

- Every session starts on a PR branch.
  - The pre-commit hook refuses commits while main is checked out.
- Each session starts with these steps, and stops if any of them fails.
  - Run `npm ci`, for checkouts without installed dependencies.
  - Run `just setup`.
  - Confirm that `git config --local core.hooksPath` prints `script/hook`.
  - Run `just check`.
- Each commit follows red, green, refactor.
- The developer writes each message to CONTRIBUTE.md's format.
- It commits and pushes after every commit.
  - The maintainer can follow each one and stop the run early.
- It reads the CI result after each push, and stops if it is red.
  - It uses the public GitHub API, without a login.
- After each commit it reports in its session.
  - The subject, one sentence of what changed, and pass or fail.
  - The diff stat, because scope drift is invisible in prose.
  - The red phase: the tests that failed before the implementation.
- A test that passes before its implementation exists proves nothing.
  - The developer stops and reports it rather than carrying on.
- It stops, reports and waits on any escalation trigger.
  - A test failure it cannot resolve within the plan.
  - Scope beyond the plan.
  - Docs contradicting the code.
  - An ambiguous contract or field-mapping question.
- Its only way to change anything on GitHub is `git push`.
  - No `gh`, no PR comments, and no opening PRs.
  - GitHub has no simple permission for comments without wider access.
- It never:
  - force-pushes or rewrites pushed history,
  - commits to main,
  - bypasses a hook,
  - reads credentials or environment secrets,
  - writes through a path that leaves the repository.

### Review

- Review leaves no comments on GitHub.
- The reviewer checks out the pushed branch in its sandbox.
- It verifies each commit by rerunning it.
  - The red phase is rerun too.
  - The commit's tests on its parent's code must fail.
  - A commit whose tests pass there is flagged.
- It reviews each commit on the ladder (see "The ladder").
  - The commit message wording is part of the review.
- The maintainer discusses the findings with the reviewer.
  - The maintainer relays them to the developer.
  - They land as follow-up `Fix:` or `Ref:` commits on the branch.
- The branch is then signed off or returned, as "Sign-off" describes.

### Visual review

Visual review of markup changes happens after the last commit.
Its revisions land as follow-up commits too.

- On the dev machine, the local dev server.
- From a phone with no setup, the reviewer builds the pushed branch.
  - It builds in its sandbox.
  - It sends screenshots at phone and desktop widths.
  - Or it publishes the static output as a private page.
    - Only for content already meant to be public.
- From a phone in the interim, an SSH local forward.
  - Test it first.
  - Some phone SSH clients drop the tunnel when backgrounded.
- Later, a WireGuard network.
  - Dev servers reachable only over that interface.
    - Firewalled until the server can bind to it.
    - See usage/build.md.
- Never a public tunnel or a router port-forward.
- Dev-server recipes take a port parameter, so several can run.
- `usage/build.md` covers the dev server's network setup.
- No server-rendered work is planned.
  - Server checks run in a sandbox until the WireGuard network exists.

### Stopping a run

- The maintainer interrupts the developer session at any point.
- Pushed commits stay and are fixed forward.
- Only the maintainer may reset or force-push a feature branch.
