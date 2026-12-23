---
description: Record the human decision on a task awaiting acceptance (verified, `[~]`) or on a finished increment; never accepts on the human's behalf
argument-hint: '[T-N ...] | prirustek'
disable-model-invocation: true
allowed-tools: Read, Glob, Grep, Write, Edit, Bash(node scripts/records.mjs overview:*), Bash(node scripts/records.mjs show:*), Bash(node scripts/records.mjs check:*)
---

# Accept task

Human-decision step. You present the evidence and record what the human
decides; you do not decide, fix or implement.

## Language

Talk to the human in **Czech**; write project documents in Czech; IDs and
slugs ASCII. Invocation argument: `$ARGUMENTS`.

## Load first

Read records through `scripts/records.mjs` (one line per record, or one record
by ID); open a whole records file only to write into it. Without a shell, open
the file and read only the heading or bullet of that ID.

1. `AGENTS.md` - "Consent and evidence" (already loaded).
2. `node scripts/records.mjs overview --type T --open` - tasks in state
   `akceptace` wait for the human; then `node scripts/records.mjs show T-N` for
   each selected task and the `AC-N` and `D-N` it names.
3. For `prirustek` also `PROJECT.md` (phase, active increment) and
   `node scripts/records.mjs overview --type AC`.

## Select

- Task IDs from the argument; each must be in state `akceptace` (`Stav: [~]`
  with the `Hotovo (...)` evidence). A task that is `[ ]`, `[!]` or still
  being worked on is not ready: say so and stop.
- No argument: list the `akceptace` tasks and ask which to present.

## Present the evidence (before asking)

For each task: what the human is asked to confirm (acceptance requirement in
the record), the recorded result (commands, branch), what is **not verified**,
the `AC-N` it covers and the branch state (`git log --oneline <main>..<branch>`,
merged or not). Do not re-run checks unless asked; if the record does not
cover the current worktree, say so.

Then ask for an explicit decision per task: **přijmout**, **přijmout
s výhradou** (name the reservation) or **vrátit k dopracování** (name why).
Silence, "pokračuj", approving a tool prompt or green tests is not
acceptance. End your turn here and wait for the answer.

## Record the decision

`<kdo>` is the human's name as given in this conversation, never yours.

- Accepted: add `Akceptace (RRRR-MM-DD): přijato, schválil <kdo>.` on its own
  line before `Stav:` and set `Stav: [x] hotovo`.
- With reservation: `Akceptace (RRRR-MM-DD): přijato s výhradou, schválil <kdo>.
  Výhrada: ...; zbytkové riziko: ...` (one line) and `Stav: [x] hotovo`. A
  follow-up task or idea only if the human asks; an unverified `AC-N` stays
  unverified.
- Returned: rewrite the record to the open form (`- nazev:`, `Cíl:` = what must
  change, `Splňuje:`, `Závisí na:`, `Riziko:`, `Model:`, `Hotovo, když:`,
  `Stav: [ ]`) and keep the old `Hotovo (...)` text in `Poznámky:` after
  `Vráceno (RRRR-MM-DD): <reason>.`. List the tasks that depend on it and are
  already started and ask whether they need rework; do not change them.

Do not edit `LOGS.md`.

## Increment (`prirustek`)

1. Precondition: every task of the active increment is `[x]` and none is in
   state `akceptace`; otherwise list the missing ones and stop.
2. Set the phase in `PROJECT.md` to `akceptace` (date, reason). Present which
   `AC-N` of the increment have evidence and which do not, accepted
   reservations and known defects.
3. On the human's explicit yes add a `D-N` "Akceptace přírůstku" with the
   `Schválení:` block (bullets `Rozsah` = the `AC-N` and tasks, `Revize` =
   commit or "ve znění k RRRR-MM-DD", `Schválil`, `Datum`) and set `AC-N` to
   `[x]` only where the evidence was accepted. Update "Aktivní přírůstek";
   the next step (`/discover-project`, pause, close) is the human's choice.
4. Otherwise record the requested rework as `Q-N` or as tasks via
   `/plan-increment`.

## Not allowed

Accepting without the explicit decision; implementing fixes; editing
`SPEC.md` to match the result; weakening tests; committing, pushing or merging
(merging needs its own explicit yes, see `AGENTS.md`).

## Check records

Run `node scripts/records.mjs check` and fix every `FAIL`; after adding a
`D-N` first run `node scripts/records.mjs index --write` (it asks for
permission). Quote the last line of the check in the handover.

## Handover (Czech, short)

- Decision per task and what was recorded (`Akceptace`, `Vráceno`, `D-N`).
- Reservations and `AC-N` that remain unverified.
- Records check: the last line.
- Next step: `/work-task T-N` for returned tasks, merge only on the human's
  explicit yes, or the human's choice after an increment.
