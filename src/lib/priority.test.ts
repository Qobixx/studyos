// Run: npm test  (Node's built-in test runner, no extra dependency)
import { test } from "node:test"
import assert from "node:assert/strict"
import { examPlan, rankTasks, studySuggestions, topicSuggestions } from "./priority.ts"
import type { Exam, KnowledgePage, Module, Task } from "./types.ts"

const now = new Date(2026, 0, 10, 9)
const base = { created_at: "", updated_at: "", is_demo: false }
const mod = { ...base, id: "m1", name: "Datenbanken", importance: 3, progress: 30 } as Module
const exam = { ...base, id: "e1", module_id: "m1", title: "Klausur Datenbanken", date: "2026-01-15", progress: 25 } as Exam
const task = (id: string, p: Partial<Task>) =>
  ({ ...base, id, title: id, priority: "mittel", status: "offen", archived: false, module_id: null, due_date: null, estimated_minutes: null, ...p }) as Task

test("overdue beats far-away high priority", () => {
  const ranked = rankTasks([task("far", { priority: "hoch", due_date: "2026-02-20" }), task("late", { due_date: "2026-01-08" })], [mod], [exam], now)
  assert.equal(ranked[0].item.id, "late")
  assert.ok(ranked[0].reasons.some((r) => r.includes("überfällig")))
})

test("upcoming exam with low progress raises module tasks and explains why", () => {
  const ranked = rankTasks([task("other", {}), task("db", { module_id: "m1" })], [mod], [exam], now)
  assert.equal(ranked[0].item.id, "db")
  assert.ok(ranked[0].reasons.includes("Lernstand nur 30 %"))
})

test("done and archived tasks are excluded", () => {
  assert.equal(rankTasks([task("d", { status: "erledigt" }), task("a", { archived: true })], [], [], now).length, 0)
})

test("study suggestion spreads remaining prep over days, clamped and rounded", () => {
  const [s] = studySuggestions([exam], [mod], now)
  assert.equal(s.days, 5)
  assert.equal(s.minutes, 180) // 75% of 20h = 900 min / 5 days = 180
  assert.match(s.text, /in 5 Tagen/)
})

const topic = (id: string, status: KnowledgePage["status"], kind: KnowledgePage["kind"] = "seite") =>
  ({ ...base, id, title: id, module_id: "m1", parent_id: null, content: "", kind, status, position: 0 }) as KnowledgePage

test("topic suggestion names the weak topic and the exam", () => {
  const s = topicSuggestions([topic("SQL-Joins", "grundkenntnisse"), topic("ER", "gut_verstanden"), topic("Überblick", "nicht_gelernt", "thema")], [exam], now)
  assert.equal(s.length, 1)
  assert.equal(s[0].text, "Klausur Datenbanken ist in 5 Tagen. Dein Verständnis für SQL-Joins ist noch niedrig. Plane heute 45 Minuten dafür ein.")
})

test("exam plan fills days weakest first and reports missing time", () => {
  const pages = [topic("a", "in_bearbeitung"), topic("b", "nicht_gelernt"), topic("c", "pruefungssicher")]
  const plan = examPlan(exam, pages, 60, now) // 5 days left → 4 study days
  assert.equal(plan.days[0].items[0].page.id, "b")
  assert.equal(plan.needed, 90)
  assert.equal(plan.missing, 0)
  assert.equal(examPlan(exam, pages, 15, now).missing, 30)
})
