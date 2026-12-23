---
name: agentic-engineering
description: "Use for non-trivial project changes, idea triage, requirements, task planning, decisions, evidence, and handoffs in tools without the entry commands (Codex), or when such work starts outside a command in Claude Code or GitHub Copilot."
---

# Traceable Project Work

Tool-neutral version of the workflow. If your tool offers the entry commands
(`/discover-project`, `/plan-increment`, `/work-task T-N`, `/accept-task`; source in
`.claude/commands/`), the command replaces this skill. The rules on risk class, task branch,
consent, records and model tiers are in `AGENTS.md` and are not repeated here.

## Before implementation

1. Find the task and what it refers to with `node scripts/records.mjs overview --open` and
   `node scripts/records.mjs show <ID>`; open a whole records file only to write into it.
2. Separate the requested outcome from assumptions, out-of-scope work and open questions.
3. An idea without approval or clear acceptance criteria is recorded and analysed, not
   implemented.
4. Say briefly what you will change, the main risk and the cheapest check that could prove it
   wrong. Set `Riziko:` in the task ("Risk class" in `AGENTS.md`); for class C or D wait for
   approval of the plan before any edit.

## Which record holds what

- `IDEAS.md` - ideas with stable IDs (`Nazev`, `Navrh`, `Stav`, `Vazby`); deferred and
  rejected ones stay. Idea and task link to each other.
- `TASKS.md` - current task state, work notes and verification evidence.
- `DECISIONS.md` - approved choices with reason, consequences, date and actual approver.
- `PROJECT.md` - phase, active increment, open questions `Q-N`.
- `AGENT-NOTES.md` - terse English notes for the next agent; no evidence, no approval.
- `LOGS.md` - generated, never edited by hand.
- None of them holds prompts, transcripts, credentials or personal data.

## Verification and handoff

1. Test the riskiest assumption first, with the narrowest check.
2. Each acceptance criterion ends with an automated check, a reproducible manual scenario or
   the explicit statement that it is unverified. A documentation edit or a typecheck does not
   prove behaviour.
3. Update the task state and evidence, run `node scripts/records.mjs check`, and hand off in
   the format of "Output" in `AGENTS.md`.

## Editing skills

`.agents/skills` is the source, `.claude/skills` a generated mirror: after a change run
`npm run agent:skills:sync` and `npm run agent:skills:check`.
