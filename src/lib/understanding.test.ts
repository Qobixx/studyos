import { test } from "node:test"
import assert from "node:assert/strict"
import { moduleLectureFiles, understandingSummary } from "./understanding.ts"

test("score over rated files only", () => {
  const s = understandingSummary([{ understanding: "verstanden" }, { understanding: "teilweise" }, { understanding: "nicht_verstanden" }, { understanding: null }, {}])
  assert.deepEqual(s.counts, { nicht_verstanden: 1, teilweise: 1, verstanden: 1, offen: 2 })
  assert.equal(s.rated, 3)
  assert.equal(s.score, 50)
  assert.equal(understandingSummary([]).score, null)
})

test("module counts every file of its lectures, not lecture averages", () => {
  const docs = [
    { module_id: "m", lecture_id: "l1", understanding: "verstanden" as const },
    { module_id: "m", lecture_id: "l1", understanding: "verstanden" as const },
    { module_id: "m", lecture_id: "l1", understanding: "teilweise" as const },
    { module_id: "m", lecture_id: "l2", understanding: "nicht_verstanden" as const },
    { module_id: "m", lecture_id: null, understanding: null },
    { module_id: "x", lecture_id: "l3", understanding: "nicht_verstanden" as const },
  ]
  const s = understandingSummary(moduleLectureFiles(docs, "m"))
  assert.equal(s.total, 4)
  assert.equal(s.score, 63) // (1 + 1 + 0.5 + 0) / 4
})
