import { test } from "node:test"
import assert from "node:assert/strict"
import { berlinLocal, buildFeed, escapeText, eventTitle, foldLine, newFeedToken, utcStamp, withModule } from "./ics-export.ts"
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
    location: "", lecturer: "", notes: "", recurrence: "none", recurrence_until: null, updated_at: "2026-12-01T00:00:00Z", module: "SWT", module_code: "",
  }, {
    id: "v2", title: "Vorlesung Datenbanken", type: "vorlesung", start_at: "2026-10-14T08:15:00Z", end_at: "2026-10-14T09:45:00Z",
    location: "H 2.01", lecturer: "Prof. Meier", notes: "", recurrence: "weekly", recurrence_until: "2027-02-05", updated_at: "2026-10-01T00:00:00Z", module: "Datenbanken", module_code: "DB",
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
  assert.equal(parsed.length, 4)
  assert.ok(!ics.includes("["))
  assert.equal(parsed[0].title, "📌 Abgabe: Übungsblatt 7; Teil A, B – Datenbanken")
  assert.equal(parsed[0].notes, "Modul: Datenbanken\nPriorität: Hoch\nAufgabe 1–3\nmit Code")
  assert.equal(parsed[1].title, "🎓 Prüfung: Klausur Mathe 1")
  assert.equal(parsed[1].location, "H 1.01")
  assert.equal(parsed[2].title, "📌 Abgabe: Projektbericht – SWT")
  // timetable: weekly series in Berlin local time (10:15 in summer time), module name not repeated
  assert.ok(ics.includes("DTSTART;TZID=Europe/Berlin:20261014T101500\r\nDTEND;TZID=Europe/Berlin:20261014T114500"))
  assert.ok(ics.includes("RRULE:FREQ=WEEKLY;UNTIL=20270205T215959Z"))
  assert.equal(parsed[3].title, "Vorlesung Datenbanken")
  assert.equal(parsed[3].recurrence, "weekly")
  assert.equal(parsed[3].notes, "Modul: Datenbanken\nDozent: Prof. Meier")
  assert.ok(ics.includes("BEGIN:VTIMEZONE"))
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

test("titles and Berlin time", () => {
  assert.equal(withModule("Übungsblatt 3", null), "Übungsblatt 3")
  assert.equal(withModule("Übung Mathe 1", "Mathe 1"), "Übung Mathe 1")
  assert.equal(eventTitle({ title: "Abgabe Projekt", type: "abgabe", module: null }), "📌 Abgabe Projekt")
  assert.equal(eventTitle({ title: "Mathe", type: "klausur", module: null }), "🎓 Klausur: Mathe")
  assert.equal(berlinLocal("2026-01-15T08:15:00Z"), "20260115T091500")
  assert.equal(berlinLocal("2026-07-15T08:15:00Z"), "20260715T101500")
})

test("empty feed", () => {
  const ics = buildFeed({ tasks: [], exams: [], events: [] }, { appUrl: "https://x" })
  assert.equal(parseIcs(ics).length, 0)
  assert.ok(ics.includes("REFRESH-INTERVAL;VALUE=DURATION:PT1H"))
})
