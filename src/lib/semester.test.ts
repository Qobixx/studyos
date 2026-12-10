import { test } from "node:test"
import assert from "node:assert/strict"
import { ectsSummary, fmtGrade, gradeAverage } from "./semester.ts"

test("ECTS-weighted average, truncated to one decimal like German exam offices", () => {
  assert.equal(gradeAverage([{ ects: 8, grade: 1.3 }, { ects: 5, grade: 2.7 }, { ects: 6, grade: null }]), 1.8) // 1.838…
  assert.equal(gradeAverage([{ ects: 5, grade: null }]), null)
  assert.equal(fmtGrade(1.8), "1,8")
})

test("ECTS summary", () => {
  assert.deepEqual(ectsSummary([{ ects: 8, status: "abgeschlossen" }, { ects: 6, status: "aktiv" }]), { total: 14, done: 8 })
})
