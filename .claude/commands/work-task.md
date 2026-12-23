---
description: Execute one planned task T-N on its own branch with real verification; delegates only large routine work to a cheaper model
argument-hint: '[T-N]'
---

# Work task

Runs on the session model, which normally does the task itself. Evidence comes
from checks run here, never from a delegate's report.

## Language

Talk to the human in **Czech**. Task evidence and handover are Czech.
Working notes go to `AGENT-NOTES.md` in English. Invocation argument:
`$ARGUMENTS`.

## Load first

Read records through `scripts/records.mjs` (one line per record, or one record by
ID) and open a whole records file only to write into it. Without a shell, open
the file and read only the heading or bullet of that ID.

1. `AGENTS.md` - "Risk class", "Task branch", "Consent and evidence" (already loaded).
2. `node scripts/records.mjs overview --type T --open` - open tasks; then
   `node scripts/records.mjs show T-N` for the task, its `Závisí na` tasks and
   the `AC-N` and `D-N` it names.
3. `node scripts/records.mjs overview --type Q --open` - blocking `Q-N`.
4. The files the task touches (actual worktree, not memory), the relevant
   skills in `.agents/skills`, and `AGENT-NOTES.md#sections` (entries for that
   area: `grep -n -i <topic> AGENT-NOTES.md`).

## Select and check

Use the id from the argument; with no argument pick the only `[ ]` task whose
dependencies are `[x]`, otherwise list candidates and ask.

Stop and report if: dependencies are not done; a required decision is not
approved; the risk class is C or D and the plan is not approved; `Hotovo,
když` names no executable check; the working tree has someone else's
uncommitted changes (ask - do not carry them over).

## Execute

1. Tell the human in one or two sentences what you are going to do. For class
   C/D present the plan and wait for approval. Later give a short update only
   when a major part starts, the plan changes or something slow is launched.
2. Branch `git switch -c task/T-N-short-name` from the main branch and set
   `Stav: [~]` in `TASKS.md`.
3. Implement. Do it yourself unless "Delegate" below applies. While working,
   run only the check that covers what you just changed (one test file, a
   typecheck).
4. Class C, or any change under `src/app/api` or to authorization: get an
   independent review, see "Review" below.
5. When the change is finished, run the full set once: `npx tsc --noEmit -p .`,
   `npx vitest run`, `npm run lint`, `npm run agent:skills:check` when skills
   changed, plus the live check for API/UI changes from `AGENTS.md`. Repeat a
   check only if it failed or something it covers changed since. Never report
   an unrun check as passed.
6. Evidence: replace the task record by the short done form
   (`Hotovo (RRRR-MM-DD): ...` what, "Ve větvi `task/T-N-slug`", which
   commands, results, **not verified**) and `Stav: [x]`. A requirement of human
   acceptance keeps it `[~]`.
7. Run `node scripts/records.mjs check`; it must end with `PASS`.
8. Commit on the task branch in logical steps (`TASKS.md` together with
   `LOGS.md`). Never commit to main, never push, never merge without the
   human's explicit yes.

## Delegate

Delegate only a class A/B task that is both large (many files, repetitive) and
self-contained enough to hand over in writing. Handing over a small task costs
more than doing it. Use one `task-executor` (Agent tool,
`subagent_type: task-executor`, `model: haiku` for `lehky`, `model: sonnet` for
`stredni`) and fill every line:

```text
Goal:
Task record (T-N) and AC:
Files you may change:
Files you must not touch: TASKS.md, SPEC.md, DECISIONS.md, AGENTS.md, .claude/, tests you are not asked to change
Pattern to follow (file or skill):
Targeted check to run and expected result:
Stop and report when: a decision of class C/D is needed, 2 failed attempts
```

Read the resulting diff and reject anything outside the scope. After two
unsuccessful rounds finish it yourself or stop and report. The full set in
step 5 is run by you, not by the delegate.

## Review

The reviewer has no shell, so give it the diff as a file (`logs/` is ignored by
git). New files must be known to git to appear in it:

```text
git add -N .
git diff --merge-base <main> --output=logs/review-T-N.diff
```

Call `subagent_type: nextjs-app-reviewer` with the path of that file, the `T-N`
and the `AC-N`. It reports everything it finds; you decide. Confirm each
finding in the code, fix the ones that affect correctness, security or an
`AC-N`, and list the rest in the handover. Delete the diff file. One round is
enough unless a fix changed the authorization logic.

## Scope changes

A new requirement, a contradiction with `SPEC.md` or a needed deviation is
not solved inside the task: record `Q-N` (`PROJECT.md`) or an `IDEA-N`, keep
the task in scope, report it. Never edit `SPEC.md` to match the code.

## Notes

Append anything the next agent would otherwise rediscover (gotchas, commands
that worked, dead ends) to `AGENT-NOTES.md`, English, terse. It is not
evidence, a decision or an approval.

## Handover (Czech)

Follow "Output" in `AGENTS.md`: what changed, how it was verified (exact
commands), what is not verified, review findings left open, branch name and
`git log --oneline`, and ask for review. Do not start the next task.
