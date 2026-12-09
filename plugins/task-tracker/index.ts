import { readFile } from "node:fs/promises"
import { fileURLToPath } from "node:url"
import { Plugin, Skill } from "@opencode/plugin"

const commands = [
  ["init", "Initialize a new tracked task"],
  ["explore", "Explore a task before any code and write an exploration note"],
  ["update", "Flush this session's work into task docs"],
  ["summary", "Summarize a task, list its workstreams and prime context to resume it"],
  ["list", "List tracked tasks and their status, optionally by project or tag"],
  ["finish", "Finish a task: final summary note with PRs and outcome, mark it done"],
] as const

const root = new URL("./", import.meta.url)

function body(markdown: string) {
  return markdown.replace(/^---\r?\n[\s\S]*?\r?\n---\r?\n/, "").trim()
}

function render(template: string, args: string, sessionID: string) {
  return template
    .replaceAll("$ARGUMENTS", args)
    .replaceAll("${CLAUDE_SESSION_ID}", sessionID)
    .replaceAll("${CLAUDE_PLUGIN_ROOT}", fileURLToPath(root).replace(/\/$/, ""))
}

export default Plugin.define({
  id: "task-tracker",
  async setup(ctx) {
    const commandFiles = await Promise.all(
      commands.map(async ([name, description]) => ({
        name,
        description,
        template: body(await readFile(new URL(`commands/${name}.md`, root), "utf8")),
      })),
    )

    const skillLocation = fileURLToPath(
      new URL("skills/task-tracking/SKILL.md", root),
    )
    const skillContent = body(await readFile(skillLocation, "utf8"))

    await ctx.skill.transform((editor) => {
      editor.add(Skill.Info.make({
        id: Skill.ID.make("task-tracking"),
        name: Skill.Name.make("Task Tracking"),
        description:
          "Conventions and auto-maintenance for persistent task docs in a task-tracker vault; use when tracking or resuming long-running work, also across parallel sessions.",
        path: skillLocation as typeof ctx.location.directory,
        content: skillContent,
      }))
    })

    await ctx.command.transform((editor) => {
      for (const command of commandFiles) {
        editor.add({
          name: `task-tracker:${command.name}`,
          description: command.description,
          async execute({ sessionID, prompt, delivery }) {
            await ctx.session.prompt({
              ...prompt,
              sessionID,
              text: render(command.template, prompt.text, sessionID),
              delivery,
            })
          },
        })
      }
    })
  },
})

export { body, render }
