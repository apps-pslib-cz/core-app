---
description: 'Record the human decision on a task awaiting acceptance (verified, `[~]`) or on a finished increment; never accepts on the human''s behalf'
agent: agent
argument-hint: '[T-N ...] | prirustek'
tools: ['read', 'edit', 'search']
---

# Accept task

This is the Copilot entry point of a shared workflow. The workflow itself
lives in `.claude/commands/accept-task.md` (single source, not copied here): open
that file and follow it from its first heading on. Ignore its frontmatter.

Mapping for this tool:

- The argument (`$ARGUMENTS` in the workflow) is whatever the human typed
  after the command.
- The human chooses the model in the picker; this file does not pin a model
  id because ids differ by plan and change.
- No terminal: do not run commands. Where the workflow says to run
  `node scripts/records.mjs overview|show|check`, open the records file
  instead and read only the heading or bullet of the ID you need; say in the
  handover that the records check was not run.
