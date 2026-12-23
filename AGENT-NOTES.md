# Agent working notes

Notes written by agents for the next agent (any tool). Purpose: save
rediscovery - gotchas, commands that worked, dead ends, where things really
are. English on purpose (shorter, cheaper to load); the human-facing record
stays Czech in `TASKS.md`, `DECISIONS.md` and the handover.

Rules:

- Append-only: add a new entry at the end; never rewrite another entry
  (`.gitattributes` merges this file with `merge=union`, so parallel branches
  do not conflict).
- Entry = heading `## YYYY-MM-DD T-N <tool>` + at most 5 terse bullets.
  Facts only, each checkable in the repo or by a command. No opinions, no
  plans, no chat.
- This file is **not** evidence, a decision, an approval or a requirement.
  Anything durable and binding belongs in `CONVENTIONS.md`, a skill or
  `DECISIONS.md` (Czech) - promote it there in a task and say so in the entry.
- Never store prompts, transcripts, credentials, personal data or tool output.
- Read it when a task touches the same area: `grep -n -i <topic>
  AGENT-NOTES.md`; do not load the whole file once it grows past ~150 lines.
- Pruning (removing stale or promoted entries) is a dedicated task on a
  branch from the main branch, never a side effect of other work.

## 2026-11-05 T-5 claude-code
- Working tree had someone else's uncommitted changes while a new task branch
  was needed: `git clone <repo> <scratch>`, branch and commit there, then
  `git fetch <scratch> task/T-N-name:task/T-N-name` in the real repo. The
  working tree and its uncommitted changes stay untouched.
- `npm ci` fails with npm 10 (S-36 in `SISTER-REPOS.md`); `npm install` works.
- `model:` in command and agent frontmatter takes `opus`, `sonnet`, `haiku`;
  the Agent tool call can override the model per call.

## 2026-11-05 T-6 claude-code
- VS Code reads custom agents from `.claude/agents/*.md` (Claude format), so `task-executor` needs no Copilot copy (VS Code docs, checked 2026-11-05).
- Prompt files: `.github/prompts/*.prompt.md`, fields `description`, `agent`, `model`, `tools`, `argument-hint`. A `tools` list restricts the tools; `agent` must be in it to call subagents.
- Tool aliases `read edit search execute agent` come from the custom-agent reference; not yet confirmed for prompt files in a running VS Code (AC-21).

## 2026-12-01 T-9 claude-code
- Linux scratch clone: `npm install` (not `ci`) needs a second run before `node_modules/vitest` exists; it rewrites `package-lock.json` - `git checkout package-lock.json` afterwards.
- `npx prisma generate` fails offline (engine checksum); copy ignored `src/generated` from the working copy instead.
- Dirty-looking tree on the Windows mount (7 modified files) was only CRLF/LF: `git diff --ignore-cr-at-eol --stat` was empty.
- Bytes from `npm run agent:context` compare document versions; they are not tokens.

## 2026-12-02 T-10 claude-code
- `node scripts/records.mjs overview|show|check` read records without opening whole files; `index --write` is the only writer (not pre-approved in `.claude/settings.json`).
- Done tasks have no `nazev`; the overview title is the branch slug from the "Ve větvi `task/T-N-slug`" text, so keep that phrase in done records.
- Fenced code blocks are masked before records are found, so examples such as `## T-N` do not count.

## 2026-12-02 T-11 claude-code
- Command frontmatter `allowed-tools` takes `Bash(node scripts/records.mjs overview:*)`-style entries; a bare `Bash` would give the analysis commands a full shell (test forbids it).
- `npm run agent:context` counts `FILE.md#sections` as 3000 B and one `records.mjs show` as 4000 B: assumptions, not measurements. Real reads of whole files and `overview` output are exact.
- Copilot analysis wrappers have no `execute`; the commands tell them to open the heading of the ID instead.

## 2026-12-02 T-12 claude-code
- A verified task waiting for the human is `Stav: [~]` plus the `Hotovo (date)` text; `records.mjs overview` shows it as `akceptace`. Returning it means rewriting to the open form (`- nazev:`, `Hotovo, když:`), otherwise `check` fails.
- Structured `Schválení:` (bullets Rozsah, Revize, Schválil, Datum) is required from D-16; D-1 to D-15 stay free text (`LAST_FREE_TEXT_APPROVAL` in `scripts/records.mjs`).
- Mutation testing the docs tests (change one sentence, expect a failure) caught a stale "no terminal" line in the Copilot wrappers.

## 2026-12-23 T-16 claude-code
- Corrects T-11: `allowed-tools` in a command only pre-approves tools, it restricts nothing (Claude Code docs, skills page, checked 2026-12-23). The test on it guards what runs without a prompt. A subagent's `tools` field does restrict.
- `model:` and `effort:` in a command last for the turn that starts it; a multi-turn command needs the session model set (`/model`).
- `git add -N .` + `git diff --merge-base main --output=logs/x.diff` gives a shell-less reviewer committed, uncommitted and new files in one diff.
- `node_modules` installed on Windows does not run Vitest in a Linux VM (native binding); clone to a scratch folder and `npm install` there.
