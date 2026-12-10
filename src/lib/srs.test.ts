import { test } from "node:test"
import assert from "node:assert/strict"
import { cardStats, clozeAnswers, mcChoices, newCardFields, renderCloze, review, sameAnswer, studyQueue } from "./srs.ts"
import type { Flashcard } from "./types.ts"

const now = new Date(2026, 0, 10, 9)
const card = (id: string, p: Partial<Flashcard> = {}): Flashcard => ({
  id, created_at: "2026-01-01", updated_at: "", is_demo: false, module_id: null, page_id: null, front: "F", back: "B", topic: "", tags: [],
  kind: "basic", options: [], ...newCardFields(now), ...p,
})

test("a good review schedules the card into the future and logs the rating", () => {
  const { patch, log } = review(card("a"), 3, now)
  assert.ok(new Date(patch.due) > now)
  assert.equal(patch.reps, 1)
  assert.equal(log.rating, 3)
})

test("'again' on a review card counts a lapse and comes back sooner than 'easy'", () => {
  let c = card("a")
  for (let i = 0; i < 3; i++) c = { ...c, ...review(c, 3, new Date(c.due)).patch }
  const at = new Date(c.due)
  const again = review(c, 1, at).patch
  const easy = review(c, 4, at).patch
  assert.equal(again.lapses, 1)
  assert.ok(new Date(again.due) < new Date(easy.due))
})

test("stats and queue: due before new, new limited", () => {
  const due = card("d", { state: 2, due: "2026-01-09T00:00:00Z", scheduled_days: 30, lapses: 3 })
  const cards = [card("n1"), card("n2"), due]
  assert.deepEqual(cardStats(cards, now), { total: 3, due: 1, new: 2, difficult: 1, learned: 1 })
  assert.deepEqual(studyQueue(cards, 1, now).map((c) => c.id), ["d", "n1"])
})

test("quiz helpers", () => {
  assert.deepEqual(clozeAnswers("{{SELECT}} wählt Spalten, {{ WHERE }} filtert"), ["SELECT", "WHERE"])
  assert.equal(renderCloze("{{A}} und B"), "_____ und B")
  assert.ok(sameAnswer(" Inner Join. ", "inner join"))
  const choices = mcChoices({ id: "x", back: "O(n log n)", options: ["O(n)", "O(n²)"] })
  assert.equal(choices.length, 3)
  assert.deepEqual(mcChoices({ id: "x", back: "O(n log n)", options: ["O(n)", "O(n²)"] }), choices)
})
