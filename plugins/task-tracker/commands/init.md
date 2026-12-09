---
description: Initialize a new tracked task — interview, scaffold <vault>/tasks/<id>/ with its first workstream
argument-hint: [task-id-or-ticket-key]
disable-model-invocation: true
allowed-tools: Bash, Read, Write, Edit, AskUserQuestion
---

# Initialize a new tracked task

Follow the `task-tracking` skill conventions (vault, file roles, workstreams, frontmatter, `date`
timestamps, the canonical skeletons). For the rest of this session, treat the task created here as
the **active task** and auto-maintain its docs as you work.

This session's id: `${CLAUDE_SESSION_ID}`.

## Steps

1. **Find the vault** with the skill's snippet. No config is a hard stop: say how to create
   `.berk-task-tracker.yaml` and write nothing. If the vault folder does not exist yet, create it.

2. **Decide the task id** yourself; do not ask the user to confirm it.
   - If an argument was given (`$ARGUMENTS`), use it as the basis.
   - If the work has a tracker key (e.g. `PROJ-1234`), id = `KEY-short-slug` (e.g. `PROJ-1234-add-auth`).
   - Otherwise id = a kebab slug of the goal (e.g. `blog-redesign`), formed once step 3 has
     the goal.
   - Ask only if nothing gives a basis for an id, or if `<vault>/tasks/<id>` already exists (never
     overwrite it).

3. **Gather the definition.** Ask the user for (or read from a pasted ticket): goal, why,
   in-scope, out-of-scope, acceptance criteria, constraints, links. Do not invent — ask
   for what is missing. Keep it tight. A ticket's URL goes into the `issue` frontmatter.

4. **Pick `project` and `tags`** by the skill's Frontmatter rules: read the config's `projects`,
   list the values already used in the vault, reuse before inventing. Decide them yourself; ask
   only when nothing gives a basis.

5. **Get the timestamps:** `date '+%Y-%m-%dT%H:%M'` (frontmatter) and `date '+%Y-%m-%d %H:%M'`
   (log lines).

6. **Create the structure:**
   ```bash
   mkdir -p "<vault>/tasks/<task-id>/notes" "<vault>/tasks/<task-id>/workstreams"
   ```

7. **Write `task.md`** from the skill's skeleton, filled from steps 3–5, `status: in-progress`.

8. **Write `progress.md`** from the skeleton: the 1-line description and
   `- <timestamp> — Task created.`

9. **Write the first workstream** `workstreams/<slug>.md` from the skeleton, owned by this
   session. Name it after the first line of work (e.g. `exploration`, or what the user wants done
   first; `main` when there is nothing more specific). Put the very next step in its `next`.

10. **Add the Obsidian views** that are missing, never overwriting one:
    ```bash
    mkdir -p "<vault>/views"
    for f in "${CLAUDE_PLUGIN_ROOT}"/templates/views/*.base; do
      [ -e "<vault>/views/$(basename "$f")" ] || cp "$f" "<vault>/views/"
    done
    ```

11. **Confirm:** the task id, project, tags, the vault path of the task, the first workstream, and
    that this task is now the active task for the session.

12. **Offer exploration:** suggest running `/task-tracker:explore` next, to learn the project,
    compare approaches and agree on one before any code.
