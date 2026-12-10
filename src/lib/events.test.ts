import { test } from "node:test"
import assert from "node:assert/strict"
import { occurrences } from "./events.ts"
import type { CalendarEvent } from "./types.ts"

const ev = (p: Partial<CalendarEvent>) => ({ id: "e", recurrence: "none", recurrence_until: null, ...p }) as CalendarEvent

test("weekly series expands once per week inside the range and respects until", () => {
  const e = ev({ start_at: new Date(2026, 0, 5, 10).toISOString(), end_at: new Date(2026, 0, 5, 12).toISOString(), recurrence: "weekly", recurrence_until: "2026-01-26" })
  const occ = occurrences([e], new Date(2026, 0, 10), new Date(2026, 1, 28))
  assert.deepEqual(occ.map((o) => o.start.getDate()), [12, 19, 26])
})

test("single event outside range is skipped", () => {
  const e = ev({ start_at: new Date(2026, 0, 1, 10).toISOString(), end_at: new Date(2026, 0, 1, 11).toISOString() })
  assert.equal(occurrences([e], new Date(2026, 0, 2), new Date(2026, 0, 9)).length, 0)
})
