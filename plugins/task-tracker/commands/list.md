---
description: List tracked tasks in the vault and their status, optionally filtered by project or tag
argument-hint: [project-or-tag] [--all]
disable-model-invocation: true
allowed-tools: Bash, Read
disallowed-tools: Write, Edit
---

# List tracked tasks

1. **Find the vault** with the `task-tracking` skill's snippet; no config is a hard stop.

2. **Read every task's frontmatter** in one pass:
   ```bash
   awk 'FNR==1{n=0} /^---$/{n++; next} n==1 && /^(title|status|project|tags|updated):/ {print FILENAME "\t" $0}' "<vault>"/tasks/*/task.md
   ```
   No `tasks/` or no `task.md` files: say there are no tracked tasks yet and suggest
   `/task-tracker:init`.

3. **Filter** by `$ARGUMENTS`:
   - a word that matches a `project` value or a tag keeps only those tasks;
   - without `--all`, leave out `status: done` tasks and say how many were hidden.

4. **Render** a table grouped by project, newest `updated` first: id (the folder name), title,
   status, tags, updated. Mention that the vault's `views/` show the same in Obsidian.

Read-only: do not modify anything.
