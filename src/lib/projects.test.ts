import { test } from "node:test"
import assert from "node:assert/strict"
import { projectProgress, repoName } from "./projects.ts"
import type { Milestone, Project, Task } from "./types.ts"

const p = { id: "p", status: "aktiv" } as Project
test("progress counts milestones and tasks of the project", () => {
  const ms = [{ project_id: "p", done: true }, { project_id: "p", done: false }, { project_id: "x", done: true }] as Milestone[]
  const ts = [{ project_id: "p", status: "erledigt", archived: false }, { project_id: "p", status: "offen", archived: false }] as Task[]
  assert.equal(projectProgress(p, ms, ts), 50)
  assert.equal(projectProgress(p, [], []), 0)
  assert.equal(projectProgress({ ...p, status: "abgeschlossen" }, [], []), 100)
})

test("repoName", () => {
  assert.equal(repoName("https://github.com/jonas/mensa-app"), "jonas/mensa-app")
  assert.equal(repoName("https://github.com/jonas/mensa-app.git/"), "jonas/mensa-app")
  assert.equal(repoName("https://evil.com/github.com/a/b"), null)
  assert.equal(repoName(null), null)
})
