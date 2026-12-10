import { test } from "node:test"
import assert from "node:assert/strict"
import { guessType, parseIcs, parseIcsDate } from "./ics.ts"

const ICS = [
  "BEGIN:VCALENDAR", "VERSION:2.0",
  "BEGIN:VEVENT", "SUMMARY:Vorlesung Datenbanken", "LOCATION:H 2.01\\, Gebäude A", "DTSTART:20261014T081500Z", "DTEND:20261014T094500Z",
  "RRULE:FREQ=WEEKLY;UNTIL=20270203T235959Z", "DESCRIPTION:Erste Zeile\\nzweite Zeile mit sehr langem Text, der", "  umgebrochen wurde", "END:VEVENT",
  "BEGIN:VEVENT", "SUMMARY:Klausur Mathe", "DTSTART;VALUE=DATE:20270209", "END:VEVENT",
  "BEGIN:VEVENT", "SUMMARY:Übung", "DTSTART:20261015T100000", "RRULE:FREQ=WEEKLY;COUNT=3", "END:VEVENT",
  "BEGIN:VEVENT", "SUMMARY:kaputt", "END:VEVENT",
  "END:VCALENDAR",
].join("\r\n")

test("parses events, escapes, folded lines, weekly rules", () => {
  const ev = parseIcs(ICS)
  assert.equal(ev.length, 3)
  assert.equal(ev[0].start_at, "2026-10-14T08:15:00.000Z")
  assert.equal(ev[0].end_at, "2026-10-14T09:45:00.000Z")
  assert.equal(ev[0].location, "H 2.01, Gebäude A")
  assert.equal(ev[0].notes, "Erste Zeile\nzweite Zeile mit sehr langem Text, der umgebrochen wurde")
  assert.equal(ev[0].recurrence, "weekly")
  assert.equal(ev[0].type, "vorlesung")
  assert.equal(ev[1].type, "klausur")
  assert.equal(new Date(ev[1].end_at).getTime() - new Date(ev[1].start_at).getTime(), 86_400_000)
  assert.equal(ev[2].recurrence_until, "2026-10-29")
  assert.equal(ev[2].type, "uebung")
})

test("dates and types", () => {
  assert.equal(parseIcsDate("nope"), null)
  assert.equal(parseIcsDate("20270209")?.allDay, true)
  assert.equal(guessType("Mensa"), "persoenlich")
})
