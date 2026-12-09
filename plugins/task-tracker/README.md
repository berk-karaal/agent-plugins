# task-tracker

A Claude Code and OpenCode V2 plugin for **persistent task tracking**. Keeps long-running tasks
(work that spans days, sessions, or context resets) recoverable, in a **vault**: a plain folder of
markdown that Obsidian can open. A task is addressed by its id from any directory, and several
sessions can work on one task at the same time, each in its own **workstream**.

## Install in Claude Code

```text
/plugin marketplace add berk-karaal/agent-plugins
/plugin install task-tracker@berk-karaal
```

## Install in OpenCode V2

Requires OpenCode V2 2.0.15 or newer (earlier versions can't install from a repo subdirectory).

```sh
opencode plugin add 'github:berk-karaal/agent-plugins#main::path:plugins/task-tracker'
```

Restart the client after installation. Both clients get the same commands and skill.

## Setup

Create `.berk-task-tracker.yaml` in a folder above your projects, or in `~/`:

```yaml
vault: ./tasks-vault   # absolute, ~/…, or relative to this file's folder
projects:              # optional: allowed values for a task's `project`; `other` is always allowed
  - api
  - web-app
```

Every command looks for the nearest `.berk-task-tracker.yaml` from the current directory up to
`/`, so different folder trees can use different vaults. Without one, the commands stop and ask
you to create it.

Open the vault folder itself as an Obsidian vault (not a parent folder): the views expect
`tasks/` at the vault root. Claude Code asks permission for writes outside the project unless the
vault is under one of your `additionalDirectories`.

## Commands

All commands are namespaced under the plugin, so they never collide with other plugins:

| Command | What it does |
|---|---|
| `/task-tracker:init [id]` | Interview you for the task definition, pick its project and tags, scaffold `<vault>/tasks/<id>/` with its first workstream. |
| `/task-tracker:explore [id]` | Explore the task before any code: learn the project and the why, compare approaches, ask you at two check-ins, then write `notes/<date>-exploration.md` and summarize it. Changes no code. |
| `/task-tracker:update [id]` | Flush this session's work into the docs: its workstream, task-level milestones, `notes/`, frontmatter. |
| `/task-tracker:summary [id]` | **Read-only.** Report where the task stands, list its workstreams and who owns them, prime the agent to resume, and ask which workstream this session takes. |
| `/task-tracker:list [project-or-tag] [--all]` | List open tasks grouped by project, optionally filtered. |
| `/task-tracker:finish [id]` | Wrap up: close workstreams, collect PRs (with their state when `gh` is installed) and decisions, check the acceptance criteria, write `notes/<date>-final-summary.md`, set `status: done` and a one-line `outcome`, and print a paste-ready summary. |

While a task is active, the bundled `task-tracking` skill maintains the docs as the agent works.

## Personal exploration instructions

`/task-tracker:explore` also reads every `TASK_EXPLORE.md` from the project directory up to `/`
and appends them to its own instructions (deeper files win on conflict). Put one in `~/` for
all projects, or in a folder above a group of projects, so it never has to live in a repo.

## The vault

```
<vault>/
├─ views/*.base                       # Obsidian views, copied by init when missing
├─ .qmd/                               # optional qmd search index
└─ tasks/<task-id>/
   ├─ task.md                          # frontmatter + goal · why · scope · acceptance criteria
   ├─ progress.md                      # task-level milestone log
   ├─ workstreams/<slug>.md            # one line of work: status · next step · log · its notes
   └─ notes/YYYY-MM-DD-HH-mm-<slug>.md # detailed findings, shared by all workstreams
```

- `<task-id>` is a ticket key + slug (`PROJ-1234-add-auth`) when one exists, else a kebab
  slug (`blog-redesign`).
- `task.md` frontmatter carries `status`, `project` (one value), `tags` (several), `aliases`,
  `issue` (ticket URL), `created` and `updated`. The agent reuses project and tag values already in the vault before
  adding new ones.
- Timestamps come from the real `date` command, never guessed.

## Parallel sessions

Each session works in one workstream. Start a second session on a running task with
`/task-tracker:summary <id>`: it lists the workstreams with their owner session, area and age, and
asks which one to take or whether to start a new one.

- A workstream's status lines belong to one session, so parallel sessions never edit the same
  line. Notes are one file per write, so they never collide either.
- Before touching a repo or path, the agent checks the other workstreams. If an active one from
  another session, updated in the last 24h, claims the same area, it asks you first. There are no
  locks.
- Taking over a workstream from a finished session just records the new session as its owner.

## Obsidian views

`init` copies these into `<vault>/views/`, one file per screen, so each opens from the file tree.
It adds only missing files and never overwrites one you customised, so views added to the plugin
later reach your vault on the next `init`.

| File | Shows |
|---|---|
| `board.base` | Kanban board of tasks by status (done ones for 14 days) |
| `next-actions.base` | the next step of every active or paused workstream, by task; active workstreams with owners |
| `open-by-project.base` | open tasks grouped by project; all tasks |
| `touched-recently.base` | tasks updated today; this week |
| `needs-attention.base` | blocked tasks and in-progress ones untouched for 7 days; active workstreams untouched for a day |
| `changed-today.base` | every task file modified today, by task |
| `done-recently.base` | tasks finished in the last 30 days with their outcome; all done tasks by project |
| `task-dashboard.base` | embedded in each `task.md`: that task's workstreams and notes |

Obsidian's tag pane and `#tag` search work on the `tags` frontmatter, the quick switcher finds a
task by its title through `aliases`, and `issue` URLs are clickable in every view. If you use
Daily Notes, `![[touched-recently.base#Today]]` in its template shows the day's tasks.

## Typical flow

```
/task-tracker:init PROJ-1234        # define + scaffold the task
/task-tracker:explore               # context, alternatives, agreed approach
...work; docs auto-update...
/task-tracker:update                # flush progress before stopping
# later, or in parallel, from any directory under the same config:
/task-tracker:summary PROJ-1234     # read-only resume: status, workstreams, pick one
/task-tracker:finish PROJ-1234      # final summary, PRs, outcome; task done
```

## Optional: qmd search

If the [qmd](https://github.com/tobi/qmd) CLI is installed, agents search a task's docs with it
(`qmd query "<question>" -c <task-id>`). The index lives in `<vault>/.qmd/`, gets a collection per
task the first time the task is searched, and is refreshed right before each search (`qmd update`
is incremental; embeddings build in the background). Without qmd, agents scan `notes/` directly.

## Upgrading from the `.tasks/` version

The project-local `.tasks/` layout, `INDEX.md`, and the `link` / `unlink` commands are gone, and
there is no migration. Old `.tasks/` folders stay on disk untouched; ask your agent to re-create
any task you still need in the vault.
