import assert from "node:assert/strict"
import { execFileSync } from "node:child_process"
import { mkdirSync, mkdtempSync, readdirSync, readFileSync, realpathSync, writeFileSync } from "node:fs"
import { tmpdir } from "node:os"
import { join } from "node:path"
import test from "node:test"
import { fileURLToPath } from "node:url"
import { body, render } from "../index.ts"

const skill = readFileSync(new URL("../skills/task-tracking/SKILL.md", import.meta.url), "utf8")

function snippet(heading) {
  const section = skill.slice(skill.indexOf(heading))
  return section.match(/```(?:bash|yaml)\n([\s\S]*?)```/)[1]
}

function resolveVault(cwd) {
  return execFileSync("bash", ["-c", snippet("## Finding the vault")], { cwd, encoding: "utf8" })
}

test("strips command frontmatter", () => {
  assert.equal(body("---\ndescription: Example\n---\n\nRun $ARGUMENTS."), "Run $ARGUMENTS.")
})

test("fills arguments and the session id", () => {
  assert.equal(
    render("Run $ARGUMENTS as `${CLAUDE_SESSION_ID}`, again ${CLAUDE_SESSION_ID}.", "demo", "ses_1"),
    "Run demo as `ses_1`, again ses_1.",
  )
})

test("vault snippet finds the nearest config and resolves its path", () => {
  const home = realpathSync(mkdtempSync(join(tmpdir(), "tt-")))
  const deep = join(home, "work", "repo", "src")
  mkdirSync(deep, { recursive: true })

  writeFileSync(join(home, ".berk-task-tracker.yaml"), "vault: ~/personal-vault\n")
  writeFileSync(join(home, "work", ".berk-task-tracker.yaml"), 'vault: "./vault"  # work\nprojects: [a]\n')

  assert.match(resolveVault(deep), new RegExp(`^vault: ${join(home, "work", "vault")}$`, "m"))
  assert.match(
    execFileSync("bash", ["-c", snippet("## Finding the vault")], {
      cwd: home,
      encoding: "utf8",
      env: { ...process.env, HOME: home },
    }),
    new RegExp(`^vault: ${join(home, "personal-vault")}$`, "m"),
  )
})

test("vault snippet reports a missing config", () => {
  const dir = realpathSync(mkdtempSync(join(tmpdir(), "tt-")))
  assert.match(resolveVault(dir), /^NO_CONFIG$/m)
})

test("fills the plugin root without a trailing slash", () => {
  const out = render("${CLAUDE_PLUGIN_ROOT}/templates", "", "s")
  assert.equal(out, fileURLToPath(new URL("../templates", import.meta.url)))
})

test("view templates are well-formed and task.md embeds the dashboard", () => {
  const views = readdirSync(new URL("../templates/views/", import.meta.url)).filter((f) => f.endsWith(".base"))
  assert.ok(views.includes("task-dashboard.base"))
  for (const view of views) {
    const yaml = readFileSync(new URL(`../templates/views/${view}`, import.meta.url), "utf8")
    assert.match(yaml, /^filters:\n/, view)
    assert.match(yaml, /^views:\n  - type: (table|kanban)\n/m, view)
  }
  assert.match(skill, /!\[\[task-dashboard\.base#Workstreams\]\]/)
})
