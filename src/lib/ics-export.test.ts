import { test } from "node:test"
import assert from "node:assert/strict"
import { buildFeed, escapeText, foldLine, newFeedToken, utcStamp } from "./ics-export.ts"
import { parseIcs } from "./ics.ts"

const data = {
  tasks: [{
    id: "t1", title: "Übungsblatt 7; Teil A, B", description: "Aufgabe 1–3\nmit Code", due_date: "2026-12-31",
    priority: "hoch", is_submission: true, updated_at: "2026-12-17T10:00:00.000Z", module: "Datenbanken", module_code: "DB",
  }],
  exams: [{
    id: "e1", title: "Klausur Mathe 1", date: "2027-02-09T08:00:00.000Z", exam_type: "klausur", room: "H 1.01",
    topics: "Analysis", updated_at: "2026-12-01T00:00:00Z", module: null, module_code: null,
  }],
  events: [{
    id: "v1", title: "Projektbericht", type: "abgabe", start_at: "2027-01-15T22:00:00Z", end_at: "2027-01-15T23:00:00Z",
    location: "", notes: "", updated_at: "2026-12-01T00:00:00Z", module: "SWT", module_code: "",
  }],
}

test("feed is valid iCalendar and round-trips through the importer", () => {
  const ics = buildFeed(data, { appUrl: "https://example.app" })
  assert.ok(ics.startsWith("BEGIN:VCALENDAR\r\n"))
  assert.ok(ics.endsWith("END:VCALENDAR\r\n"))
  assert.ok(ics.includes("DTSTART;VALUE=DATE:20261231\r\nDTEND;VALUE=DATE:20270101"))
  assert.ok(ics.includes("DTSTART:20270209T080000Z\r\nDTEND:20270209T093000Z"))
  for (const line of ics.split("\r\n")) assert.ok(new TextEncoder().encode(line).length <= 75, line)
  const parsed = parseIcs(ics)
  assert.equal(parsed.length, 3)
  assert.equal(parsed[0].title, "[DB] Abgabe: Übungsblatt 7; Teil A, B")
  assert.equal(parsed[0].notes, "Modul: Datenbanken\nPriorität: Hoch\nAufgabe 1–3\nmit Code")
  assert.equal(parsed[1].title, "Prüfung: Klausur Mathe 1")
  assert.equal(parsed[1].location, "H 1.01")
  assert.equal(parsed[2].title, "[SWT] Abgabe: Projektbericht")
})

test("helpers", () => {
  assert.equal(escapeText("a,b;c\\d\ne"), "a\\,b\\;c\\\\d\\ne")
  assert.equal(utcStamp("2026-12-20T10:05:09.123Z"), "20261220T100509Z")
  const long = "SUMMARY:" + "ä".repeat(100)
  const folded = foldLine(long).split("\r\n ")
  assert.equal(folded.join(""), long)
  for (const p of folded) assert.ok(new TextEncoder().encode(p).length <= 75)
  assert.match(newFeedToken(), /^[0-9a-f]{64}$/)
  assert.notEqual(newFeedToken(), newFeedToken())
})

test("empty feed", () => {
  const ics = buildFeed({ tasks: [], exams: [], events: [] }, { appUrl: "https://x" })
  assert.equal(parseIcs(ics).length, 0)
  assert.ok(ics.includes("REFRESH-INTERVAL;VALUE=DURATION:PT1H"))
})
