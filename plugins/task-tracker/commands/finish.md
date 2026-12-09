---
description: Finish a task — close workstreams, collect PRs and decisions, write a final summary note, mark it done
argument-hint: [task-id]
disable-model-invocation: true
allowed-tools: Bash, Read, Write, Edit, Glob, Grep, AskUserQuestion
---

# Finish a task

Wrap a task up: record what was achieved, with evidence, in one final note, and mark the task
done. Follow the `task-tracking` skill conventions (links, frontmatter, `date` timestamps).

This session's id: `${CLAUDE_SESSION_ID}`.

## Steps

1. **Find the vault** with the skill's snippet; no config is a hard stop. **Resolve the task**:
   `$ARGUMENTS` if given; else the active task; else list the open tasks and ask.

2. **Read everything:** `task.md`, `progress.md`, every workstream, and every note (the final
   summary must stand on the whole record, not the latest notes).

3. **Close the workstreams.**
   - This session's own: set `status: done`, log `- <timestamp> — Closed (task finished).`
   - `paused`, or `active` but not updated for 24h: list them and ask once whether to close them.
   - `active` and updated within 24h by another session: **stop** and tell the user which; that
     session may still be working. Go on only when the user says so, and close only the ones the
     user named.

4. **Collect PRs and issues** linked anywhere in the task:
   ```bash
   grep -rhoE 'https://github\.com/[^/ ]+/[^/ ]+/(pull|issues)/[0-9]+' "<vault>/tasks/<id>" | sort -u
   ```
   Also take `owner/repo#123` references you meet while reading. With `gh` installed, get each
   one's real state (`gh pr view <url> --json title,state,mergedAt`, `gh issue view <url> --json
   title,state`). Without `gh`, or when a call fails, list the link with state `unknown`. Flag
   PRs that are still open.

5. **Check the acceptance criteria** in `task.md` one by one against the record: met (with the
   evidence: a PR, a note, a decision) or not met. If any is not met, show them and ask whether to
   finish anyway; if the user agrees, they are recorded as not met. Otherwise stop and write
   nothing more.

6. **Write the final note** `notes/<date '+%Y-%m-%d-%H-%M'>-final-summary.md` by the skill's note
   rules (frontmatter `workstream:` is this session's workstream; add its line to that
   workstream's `## Notes`):

   ```markdown
   ---
   workstream: <slug>
   ---

   # Final summary — <task-id>

   <YYYY-MM-DD HH:MM>

   ## Outcome
   <two lines: what the task achieved>

   ## Acceptance criteria
   - [x] <criterion> — <evidence link>
   - [ ] <criterion> — not met: <why>

   ## What was done
   ### <workstream title>
   <3–6 bullets, linking the notes that hold the detail>

   ## PRs and issues
   | Link | Title | State |

   ## Decisions
   - <decision> — <who decided, when, link>

   ## Left over / follow-ups
   - <item>

   ## Where the detail lives
   - <links to the key notes>
   ```

7. **Update the task:**
   - `task.md`: tick the acceptance criteria that were met; frontmatter `status: done`,
     `outcome: "<one line>"`, bump `updated`.
   - `progress.md`: `- <timestamp> — Task done ([<final-summary note name>](notes/<file>)).`

8. **Follow-ups:** list them and ask once whether to start any as a new task. For each the user
   picks, tell them to run `/task-tracker:init` with it (do not create tasks here).

9. **Report** the outcome, the criteria status, the PR table and the note's path, then print a
   paste-ready version (short: outcome, what was done, PRs, follow-ups) for a ticket comment or
   Slack. Do not post it anywhere yourself.
