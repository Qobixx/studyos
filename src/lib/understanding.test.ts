import { test } from "node:test"
import assert from "node:assert/strict"
import { understandingSummary } from "./understanding.ts"

test("score over rated lectures only", () => {
  const s = understandingSummary([{ understanding: "verstanden" }, { understanding: "teilweise" }, { understanding: "nicht_verstanden" }, { understanding: null }, {}])
  assert.deepEqual(s.counts, { nicht_verstanden: 1, teilweise: 1, verstanden: 1, offen: 2 })
  assert.equal(s.rated, 3)
  assert.equal(s.score, 50)
  assert.equal(understandingSummary([]).score, null)
})
