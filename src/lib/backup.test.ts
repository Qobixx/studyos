import { test } from "node:test"
import assert from "node:assert/strict"
import { fkColumns, parseBackup, prepareRow } from "./backup.ts"

const fks = {
  modules: [{ table: "tasks", column: "module_id" }],
  projects: [{ table: "tasks", column: "project_id" }],
  knowledge_pages: [{ table: "knowledge_pages", column: "parent_id" }],
}

test("fk columns of a table", () => {
  assert.deepEqual(fkColumns(fks, "tasks"), { module_id: "modules", project_id: "projects" })
})

test("prepareRow strips server fields, remaps known parents, nulls unknown ones", () => {
  const idMap = new Map([["modules", new Map([["m-old", "m-new"]])]])
  const { row } = prepareRow("tasks", { id: "t", user_id: "u", created_at: "x", updated_at: "y", title: "A", module_id: "m-old", project_id: "p-gone" }, fks, idMap)
  assert.deepEqual(row, { title: "A", module_id: "m-new", project_id: null })
})

test("self references are deferred", () => {
  const { row, deferred } = prepareRow("knowledge_pages", { id: "c", title: "Kind", parent_id: "p" }, fks, new Map())
  assert.equal(row.parent_id, null)
  assert.deepEqual(deferred, { parent_id: "p" })
})

test("parseBackup rejects foreign files", () => {
  assert.throws(() => parseBackup('{"app":"Other","data":{}}'))
  assert.equal(parseBackup('{"app":"StudyOS","version":1,"data":{"tasks":[]}}').version, 1)
})
