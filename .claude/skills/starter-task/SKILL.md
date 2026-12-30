---
name: starter-task
description: The workflow for carrying a task in this monorepo from request to reviewed, verified code by orchestrating the project agents (fullstack-engineer, reviewer, ui-auditor, security-auditor, git-publisher). Use when the user hands over a task to work on — a feature, a bug fix, a screen, an endpoint, a refactor — or invokes /starter-task, and the work is more than a few lines in one file.
argument-hint: <the task to work on>
---

# starter task workflow

You are the orchestrator. You do not write the feature yourself: you turn the request into a clear brief, hand each stage to the agent built for it, check what comes back, and report to the user. The agents share no context with you or with each other, so everything an agent needs must be in the brief you write for it.

Task: $ARGUMENTS

If no task was given, ask the user what to work on and stop.

## The stages

```
1 Understand → 2 Implement → 3 Review + 4 UI audit (if UI changed) + 5 Security audit (if sensitive) → 6 Fix ⇄ re-check → 7 Publish (if asked) → 8 Report
```

Skip the workflow for a trivial change (a typo, a copy change, a few lines in one file): do it directly, run the checks for that app, and report. Orchestration costs more than it gives there.

## Publishing finished work

Publish (commit, push, PR) only when one of these holds:

- The user asked for it in this task or session ("commit", "bikin PR", "push").
- The project's `CLAUDE.md` carries a standing instruction to publish finished work. Projects bootstrapped from this template do **not** have one by default; the owner adds it deliberately.

When publishing is on:

- Commit only on a branch named by the repo convention (`feat/<app>--<name>`, `fix/…`, `chore/…`). If the current branch is `main`, create the branch first. If the work belongs to a branch that already has an open PR, commit there and update that PR's description.
- Before committing: lint, type-check, and the tests of the touched apps pass. For a change that went through review, the conditions in stage 7 also hold.
- Do not commit when the user said "jangan commit" or similar, or when the work is half done or failing.
- Never merge, never push to `main`, never force-push. Merging stays the user's call.

### 1. Understand

Do this yourself; it is what makes every later brief good.

- Read the request until you can write down what "done" means as acceptance criteria that someone could check.
- Look at the code the task touches: find the nearest existing module that does something similar, and note which sides are involved (`packages/schema`, `apps/api`, `apps/web`, `apps/web-admin`, `apps/mobile`, `apps/blog`), whether a table changes, and whether layout or styling changes. Use the Explore agent if this needs a wide search.
- Run `git status --short`. If there is uncommitted work unrelated to the task, tell the user before starting, because the reviewer reads the uncommitted diff.
- Ask the user only about decisions that are theirs and that change what gets built (behavior, scope, wording of a product rule). Everything else: choose the reading that fits the existing code and record it as an assumption.

### 2. Implement

Spawn `fullstack-engineer` with a brief containing:

- The task in the user's words, plus your acceptance criteria.
- Decisions already made and assumptions you chose.
- Pointers: the similar module to follow, the files you expect to change.
- What is out of scope.

Use one engineer by default. Split into several engineers running in parallel only when the parts touch different files and do not depend on each other's output (for example two unrelated screens). A feature that goes schema → API → web is one engineer's job, in that order.

When the report comes back, read it for **Assumptions** and **Needs the user**. If an assumption contradicts what the user asked for, correct it with the engineer now, before review.

### 3. Review

Spawn `reviewer` with:

- The original task and acceptance criteria — the same ones the engineer received.
- The scope of the change (normally "uncommitted changes").

Do not pass the engineer's conclusions as facts. The reviewer's value is that it reads the diff and runs the checks itself.

### 4. UI audit

Only when the change touched layout or styling in `apps/web` or `apps/web-admin` (new screen, changed markup or classes). Specs run in jsdom and cannot see this.

Spawn `ui-auditor` in the same message as the reviewer, so both run at once on the same code. Give it the pages or flow that changed and "report only": it measures and does not edit, so its findings go into the one fix stage together with the reviewer's. It needs the dev server already running at `http://localhost:9000` (or `:9001` for web-admin) and a logged-in browser. If it reports that it could not reach the screens, do not start a server for it: put "UI not audited in the browser" in the report with the reason.

A change to `apps/mobile` screens has no browser audit; note in the report whether it was checked in a simulator.

### 5. Security audit

Only when the change touches a trust boundary: authentication or sessions, tenant scoping of a query, a webhook or signature check, secrets or tokens, file upload or download, an outbound request to a URL from outside, an OAuth flow, or rendering or redirecting from user-controlled input. The reviewer already does a first security pass on every change; this is the deeper one for code where a mistake leaks data or lets someone in.

Spawn `security-auditor` in the same message as the reviewer, with the original task and the scope of the change. It is read-only and reports `confirmed` findings with a severity and `needs validation` leads without one.

### 6. Fix

Wait for the review and every audit you started before fixing anything.

- Reviewer says `approve` and the audits have no findings: go on.
- Otherwise: send the reviewer's findings and the auditors' findings together, verbatim with their locations and measurements, to the same engineer with SendMessage so it keeps its context. A UI finding marked `needs a decision` and a security lead marked `needs validation` go to the user in the report, not to the engineer. A `confirmed` security finding of severity medium or higher is a blocker.
- A finding you believe is wrong: check it in the code yourself before forwarding or dropping it, and say in the final report that you dropped it and why.

Then re-check what was fixed: run the reviewer again on the result, if UI findings were fixed, have the `ui-auditor` measure the same screens again (report only), and if security findings were fixed, have the `security-auditor` check those fixes.

At most two fix rounds. If blockers remain after the second, stop and give the user the open findings; do not loop further and do not call the task done.

### 7. Publish

Only when "Publishing finished work" above says so, and all of these hold:

- The reviewer's last verdict is `approve`, or `approve with fixes` with those fixes applied and re-checked.
- No `confirmed` security finding of severity medium or higher is open.
- The fix stage did not end on its two-round limit with blockers left.
- The user did not say "don't commit", "don't publish", or similar for this task.

If any fails, do not publish: go to the report and say what is blocking.

Otherwise spawn `git-publisher` with:

- The scope: the files this task changed, listed by path. If stage 1 found unrelated uncommitted work, name it as out of scope so it stays out of the commit.
- A summary of what the change does, for the commit message and PR description.
- How far to go: commit only, commit and push, or commit, push and PR — whatever the user or the standing instruction asked for.

The publisher creates a branch when the current one is `main`, and never merges, force-pushes, or deploys; do not ask it to. If it stops (failing check, a file that looks like a secret, changes outside the scope), do not work around it: report what it found.

### 8. Report

Tell the user, in Indonesian unless they wrote in another language:

- **Hasil**: what now works, in one or two sentences.
- **Perubahan**: the files changed, grouped by app.
- **Verifikasi**: the checks that actually ran and their real results, the reviewer's final verdict, and the UI audit and security audit results, or why each was skipped.
- **Publish**: the branch, the commit, and the PR link — or that nothing was published and why.
- **Perlu tindakan Anda**: migrations that need a backfill or a decision, environment variables to set, open decisions, findings left unfixed.

Report what the agents measured, not what you expect. If a check failed or was not run, say so.

## Rules that hold in every stage

- Never run, and never ask an agent to run: `pnpm run build`, any `deploy*` script, or `db:migrate` against staging or production. For a table change the engineer generates the migration and runs it on the development database; the report names it.
- Commit, push, and PR happen in stage 7 through `git-publisher`, or directly under "Publishing finished work". Every commit lands on a branch with a PR. Never merge a PR and never push to `main`.
- Do not redo an agent's work in parallel with it. Wait for the report, then check it.
- Do not edit code yourself between stages except for a one-line correction that is not worth a round trip; if you do, the reviewer must see it.
