---
description: Turn an approved scope into decisions (D-N) and small tasks (T-N) with risk class and model tier
argument-hint: '[D-N of the scope approval | current]'
model: opus
allowed-tools: Read, Glob, Grep, Write, Edit, Bash(node scripts/records.mjs overview:*), Bash(node scripts/records.mjs show:*), Bash(node scripts/records.mjs check:*)
---

# Plan increment

Analysis step: run it on the strong model tier. The quality of this plan
decides whether cheaper models can safely do the routine work later.

## Language

Talk to the human in **Czech**; write project documents in Czech; IDs and
slugs ASCII. Invocation argument: `$ARGUMENTS` (the `D-N` that approved the
scope, or `current`).

## Load first (actually open these files)

Read records through `scripts/records.mjs` (one line per record, or one record by
ID) and open a whole records file only to write into it. Without a shell, open
the file and read only the heading or bullet of that ID.

1. `AGENTS.md` - "Risk class", "Model tiers and language", "Consent and evidence"
   (already loaded).
2. `PROJECT.md` - phase, active increment, blocking `Q-N`.
3. `node scripts/records.mjs overview --type D,T,AC` - existing decisions, tasks
   and criteria; then `node scripts/records.mjs show <ID>...` for the scope
   approval `D-N`, the `AC-N` listed in it and the decisions it touches.
4. `CONVENTIONS.md#sections` (only the sections of the touched areas; list the
   headings with `grep -n '^## ' CONVENTIONS.md`) and the skills relevant to
   them (`.agents/skills/*`), so tasks name the right patterns.

## Preconditions (check, do not assume)

- A `D-N` with a filled `Schválení:` for exactly this scope exists.
- No open `Q-N` that blocks those `AC-N`.

If one fails: list the missing items as questions and stop with a pointer to
`/discover-project`. Do not plan around gaps.

## Part A - Decisions

Only decisions this increment really needs (data model, new dependency,
integration, security boundary). Compare 2-3 options, give trade-offs and a
recommendation. Write them as `D-N` with `Schválení:` left **empty** and say
"čeká na schválení". Class C/D decisions (new dependency, authorization,
migration, public API shape, `.env`/OAuth) always wait for the human. Stop and
ask before Part B if any decision is unapproved.

## Part B - Tasks

Write `T-N` records in `TASKS.md` in the project's format, exactly:

```markdown
## T-N
- nazev: short human name
Cíl: observable result.
Splňuje: AC-N
Závisí na: T-M | –
Riziko: A | B | C | D
Model: lehky | stredni | silny
Hotovo, když: concrete conditions, including the exact commands that must pass.
Stav: [ ]
```

Rules:

- One task = one reviewable change, one branch, checks that can disprove it.
- `Model:` default from risk: A -> `lehky`, B -> `stredni`, C and D ->
  `silny`. Raise it freely; lower it only with a reason in the task.
- A task that a cheaper model will do must be self-contained: name the files,
  the pattern to copy (existing file or skill), what is out of scope and the
  check that proves it. If you cannot write that, the task is too big or too
  vague - split it or keep `Model: silny`.
- Every `AC-N` of the increment is covered by at least one task; report gaps
  instead of inventing criteria.
- Do not mark tasks done, do not implement.

## Check records

After writing records run `node scripts/records.mjs check` and fix every
`FAIL`; after adding or renaming a `D-N` first run
`node scripts/records.mjs index --write` (it asks for permission). Quote the
last line of the check in the handover.

## Handover (Czech)

- Decisions: approved vs. waiting.
- Tasks with risk, model tier and dependency order; AC coverage table.
- First task to run: `/work-task T-N`.
