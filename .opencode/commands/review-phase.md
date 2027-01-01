---
description: Hand the phase just completed to the phase-reviewer subagent, then triage its findings
---

Get an independent review of the phase you just completed in this session.

Extra instructions from the user (may be empty): $ARGUMENTS

## 1. Write the handoff

Use this session's context. Keep it short and factual:

- Plan: path to the plan document and the relevant section
- Phase: its name or number
- Scope: the exact diff to review (uncommitted changes, a commit range, or a base branch), plus any untracked files
- Summary: what you implemented, in at most 8 bullets
- Deviations: anything that differs from the plan, and why
- Checks: which tests, type checks, or lint commands you actually ran, and their results. Say so if you ran none.

Do not argue that the work is correct, and do not tell the reviewer what to conclude or ignore.

If you cannot tell which phase or plan is meant, ask the user before continuing.

## 2. Launch the reviewer

Launch the `phase-reviewer` subagent once with that handoff. Wait for its report. Do not review the code yourself in its place, and do not edit files in the meantime.

## 3. Triage

Check every finding against the actual code and the plan. The reviewer can be wrong. Label each one:

- ACCEPT: the problem is real
- REJECT: it is not, with specific evidence
- DISCUSS: it needs a decision from the user

## 4. Report and stop

Show the user the reviewer's verdict, then each finding with its severity, your label, and a one-line reason. Finish with the fixes you propose.

Do not change any files until the user approves.
