---
name: task-tracking
description: Conventions and auto-maintenance for persistent task docs kept in a task-tracker vault (Obsidian-compatible, found via .berk-task-tracker.yaml). Use while working any tracked task to keep its workstream, progress.md, notes/ and frontmatter fresh, so the task survives context resets and parallel sessions.
when_to_use: When a task is tracked in a task-tracker vault, when the user mentions task progress / task docs / resuming a task, after /task-tracker:init, /task-tracker:summary or /task-tracker:explore has set an active task, or before doing substantial work that should be recoverable in a later session.
---

# Task Tracking

Persistent task docs in a **vault**: a plain folder of markdown that Obsidian can open. A task is
addressed by its id from any directory. Several sessions may work on one task at the same time,
each in its own **workstream**. Follow these conventions whenever a tracked task is active.

This session's id: `${CLAUDE_SESSION_ID}`. If that still reads as a `${...}` placeholder, use the id
a task-tracker command printed earlier in this session, else `unknown`.

## Finding the vault

The vault comes from the first `.berk-task-tracker.yaml` found walking up from the current
directory to `/`:

```bash
d="$PWD"; while [ ! -f "$d/.berk-task-tracker.yaml" ] && [ "$d" != / ]; do d=$(dirname "$d"); done
if [ -f "$d/.berk-task-tracker.yaml" ]; then
  # shortcut: reads a flat `vault: <path>` line only; switch to a YAML parser if config nests
  V=$(sed -n 's/^vault:[[:space:]]*//p' "$d/.berk-task-tracker.yaml" | sed 's/[[:space:]]*#.*//; s/^["'\'']//; s/["'\'']$//')
  V="${V/#\~/$HOME}"; case "$V" in /*) ;; *) V="$d/${V#./}" ;; esac
  echo "config: $d/.berk-task-tracker.yaml"; echo "vault: $V"
else
  echo "NO_CONFIG"
fi
```

- **No config is a hard stop.** Tell the user to create `.berk-task-tracker.yaml` in a folder above
  their projects (or `~/`), with at least `vault: <path>` (absolute, `~/…`, or relative to the
  config file's folder). Write nothing.
- Missing `vault:` key: same hard stop. Vault folder missing: `init` creates it; other commands
  stop and say so.
- Resolve once, then use absolute paths `<vault>/tasks/<task-id>/…` for every read and write.
- Read the rest of the config file yourself. Known keys:
  - `vault` — required.
  - `projects` — optional list of allowed `project` values (see Frontmatter).

## Vault layout

```
<vault>/
├─ views/*.base                         # Obsidian views, copied from the plugin by init
├─ .qmd/                                 # optional qmd search index
└─ tasks/<task-id>/
   ├─ task.md                            # frontmatter + definition
   ├─ progress.md                        # 1-line description + task-level milestone log
   ├─ workstreams/<slug>.md              # one per line of work, owned by one session at a time
   └─ notes/YYYY-MM-DD-HH-MM-<slug>.md   # detail, shared by all workstreams
```

`<task-id>` = ticket key + slug when a key exists (`PROJ-1234-add-auth`), else a kebab slug
(`blog-redesign`).

## Timestamps — always from `date`, never guessed

- Frontmatter (`created`, `updated`): `date '+%Y-%m-%dT%H:%M'` → `2026-06-21T14:30` (ISO, so
  Obsidian reads it as a date).
- Log lines and note headers: `date '+%Y-%m-%d %H:%M'` → `2026-06-21 14:30`.
- `notes/` filenames: `date '+%Y-%m-%d-%H-%M'` → `2026-06-21-14-30-summary.md`.

## Workstreams — parallel sessions

A workstream is one line of work inside a task, e.g. "API coverage" or "CI gating". Each session
works in exactly one workstream at a time; its file holds that line's status, next action and log.
Parallel sessions never edit the same status line, and each can read the others' files to know
what is going on.

- **Claim before working.** As soon as the user says what this session will work on (after
  `summary`, `init`, `explore`, or a plain request on a tracked task), create
  `workstreams/<slug>.md` from the skeleton, or take over an existing one by setting its
  `session:` to this session's id, `status: active`, and a fresh `updated`. Do it before changing
  any code.
- **Load its history on claim.** When you take an existing workstream, read its file, then the
  notes in its `## Notes` list: the newest three in full, older ones by their one-line gist,
  opening any whose gist bears on the next action. That is this line of work's prior progress
  and findings.
- **Taking over** a workstream owned by another session is normal (that session ended, or the
  user moved the work here). If the other session's `updated` is within the last 24h, ask the user
  first: it may still be running.
- **Check-in before touching an area.** Before changing files in a repo, path or service for this
  task, read the other workstreams' frontmatter. If one is `status: active`, owned by another
  session, `updated` within the last 24h, and its `area` overlaps what you are about to touch,
  stop and ask the user before going on. Otherwise go ahead. There are no locks.
- **Keep `area` honest.** List the repos, paths and topics this workstream touches; extend it when
  the work spreads.
- **Read others when it helps.** Their workstream files and notes are shared knowledge, but read
  another workstream's notes in full only when they bear on yours; their `## Notes` gists say
  which.
- **Close it.** When the line of work ends, set `status: done` (or `paused`) and say so in its log.
- Every task has at least one workstream; `init` creates the first.

## File roles

**task.md** — the definition: frontmatter, goal, why, scope (in/out), acceptance criteria,
constraints, links. Not locked: when scope or direction genuinely changes, update the affected
sections, append a dated entry to its `## Changelog`, and log the change as a milestone in
`progress.md`. All three happen together.

**progress.md** — the task-level milestone log only: a 1-line description, then dated bullets.
No status or next-action lines here; those live in workstreams. Task-level milestones:
- scope or direction change (also update `task.md` + Changelog),
- a phase completed, or a decision locked that affects the whole task,
- a workstream started or finished (one bullet, linking the workstream file),
- the task done (`/task-tracker:finish` writes the final summary and this bullet).

**workstreams/<slug>.md** — status, next action, milestone log, and the list of every note this
workstream wrote (`## Notes`), for one line of work.
Workstream milestones: a meaningful step started/completed/waiting on someone, a PR opened/merged/
closed, a blocker hit or cleared, a decision locked. On a milestone: append one concise dated
bullet, link the relevant note, refresh **Current status** and the `next` frontmatter, bump
`updated`.

**notes/<YYYY-MM-DD-HH-MM>-<slug>.md** — where detail lives: findings, write-ups, data,
`file:line` references, dead ends. One folder shared by all workstreams. Write notes freely, and
for every note:
- start it with `workstream: <slug>` frontmatter (skeleton below);
- never overwrite: if the path already exists (another session wrote it the same minute), pick
  another slug;
- add one line to this workstream's `## Notes` (create the heading if missing), as a markdown link
  so Obsidian can open it: `- <YYYY-MM-DD HH:MM> — [<one-line gist>](../notes/<file>)`.
  The gist says what the note found, not just its topic, so a later session can judge it
  without opening it. Every note, milestone or not, gets a line.

**Do NOT log a milestone for:** routine note/doc edits, intermediate findings, small or reversible
decisions, or "context is filling up." Those go to `notes/` only. Fold micro-steps into the next
milestone bullet.

## Links between docs

Every reference to another file in the task is a markdown link, so Obsidian (and editors) can
open it; never a bare path. The link text is the target's filename without `.md` (in a
workstream's `## Notes`, the note's gist instead). Paths are relative to the file the link is
written in:

| Written in | Note | Workstream |
|---|---|---|
| `progress.md`, `task.md` | `[<name>](notes/<name>.md)` | `[<slug>](workstreams/<slug>.md)` |
| `workstreams/<slug>.md` | `[<name>](../notes/<name>.md)` | `[<slug>](<slug>.md)` |
| `notes/<file>` | `[<name>](<name>.md)` | `[<slug>](../workstreams/<slug>.md)` |

A milestone bullet ends with its link:
`- 2026-06-21 14:30 — Mapped the auth flow ([2026-06-21-14-30-auth-flow](../notes/2026-06-21-14-30-auth-flow.md)).`

## Frontmatter

`task.md`:

- `status`: `in-progress` / `paused` / `blocked` / `done`.
- `updated`: bump whenever you write any of the task's docs (once per batch of writes is enough).
- `project` — exactly one value, the grouping key in Obsidian:
  - with `projects` in the config: one of those, or `other`;
  - with a ticket/issue: the issue's repository, mapped to the closest listed project (or used
    as is when the config has no `projects`);
  - nothing fits: `other`.
- `tags` — several values: repos touched and topics. Obsidian tag rules: lowercase, no spaces,
  only letters, digits, `-`, `_`, `/`, at least one non-digit. Add tags as the work spreads.
- `aliases` — `[<title>]`, so Obsidian's quick switcher finds the task by title.
- `issue` — the ticket URL when the task comes from one (Obsidian renders it as a link), else
  empty.
- `outcome` — one line on what the task achieved, added by `/task-tracker:finish`.
- **Reuse before inventing.** Before writing `project` or `tags`, list the values already used:
  ```bash
  awk 'FNR==1{n=0} /^---$/{n++; next} n==1 && /^(project|tags):/' "<vault>"/tasks/*/task.md | sort | uniq -c | sort -rn
  ```
  Pick an existing value when it fits; add a new one only when none does (no `api` next to
  `api-server`).

Workstream: `status` (`active` / `paused` / `done`), `session`, `area`, `next` (the very next
concrete step, kept current: Obsidian's Next actions view lists it across all tasks), `updated`.

## Finding information in a task

1. **`progress.md` and the workstreams first** — they are the map; follow their links into
   `notes/`.
2. **qmd, if installed** (`command -v qmd`) — preferred over scanning `notes/` by hand. The index
   is refreshed when you read, not by a hook:
   ```bash
   cd "<vault>"
   [ -d .qmd ] || qmd init
   qmd collection add "tasks/<task-id>" --name "<task-id>" 2>/dev/null || true
   qmd update                                     # fast, incremental keyword index
   (nohup qmd embed >>.qmd/embed.log 2>&1 &)      # vectors in the background; never wait
   qmd query "<what you are looking for>" -c "<task-id>"
   ```
   If `qmd query` errors or returns nothing (vectors not ready yet), use
   `qmd search "<terms>" -c "<task-id>"`.
3. **Hits are locators, not answers.** Read the whole note file a hit points to before using it.
4. **No qmd?** Scan `notes/` directly (filenames are dated + slugged; grep content).

## Hard rules

- Timestamps come from the real `date` command. Never invent them.
- Never let `progress.md` or a workstream bloat — detail belongs in `notes/`.
- Never edit another session's active workstream file except to take it over as above.
- Never write a task path guessed from the current directory: always `<vault>/tasks/<task-id>/`.

## Canonical file skeletons

### task.md

```markdown
---
id: <task-id>
title: "<Task title>"
aliases: ["<Task title>"]
status: in-progress
project: <project>
tags: [<tag>, <tag>]
issue: <ticket URL, or empty>
created: <YYYY-MM-DDTHH:MM>
updated: <YYYY-MM-DDTHH:MM>
---

# <Task title> (<task-id>)

![[task-dashboard.base#Workstreams]]
![[task-dashboard.base#Notes]]

## Goal

<what we are doing>

## Why

<motivation / value>

## Scope

**In:** <in scope>
**Out:** <explicitly out of scope>

## Acceptance criteria

- [ ] <criterion>

## Constraints

- <constraint, or "none">

## Links

- <ticket / PR / doc, or "none">

## Changelog

<!-- dated entries appended when scope/direction changes; empty at init -->
```

### progress.md

```markdown
# Progress — <task-id>

<1-line task description>

## Log

- <YYYY-MM-DD HH:MM> — Task created.
```

### workstreams/<slug>.md

```markdown
---
task: <task-id>
title: "<Workstream title>"
status: active
session: <session id>
area: "<repos, paths, topics this workstream touches>"
next: "<the very next concrete step>"
updated: <YYYY-MM-DDTHH:MM>
---

# <Workstream title>

**Current status:** <status>

## Log

- <YYYY-MM-DD HH:MM> — Started.

## Notes

<!-- one line per note this workstream wrote: - <YYYY-MM-DD HH:MM> — [<gist>](../notes/<file>) -->
```

### notes/<YYYY-MM-DD-HH-MM>-<slug>.md

```markdown
---
workstream: <workstream slug>
---

# <Title>

<YYYY-MM-DD HH:MM>

<detail>
```

### Obsidian views

The plugin ships them in `templates/views/*.base`; `init` copies the missing ones into
`<vault>/views/` and never overwrites one that exists (the user may have customised it). The two
`![[task-dashboard.base#…]]` lines in `task.md` embed that task's own workstreams and notes.
