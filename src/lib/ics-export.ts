// iCalendar (.ics) export for the calendar subscription (/api/calendar/<token>.ics).
// Tasks are all-day entries on their due date, exams keep their times (UTC). Calendar entries (timetable,
// Abgaben, Klausuren …) are written in Europe/Berlin local time, so weekly series stay at the same hour across
// the switch to and from summer time, exactly like the app's own calendar.

export interface FeedTask {
  id: string
  title: string
  description: string
  due_date: string
  priority: string
  is_submission: boolean
  updated_at: string
  module: string | null
  module_code: string | null
}

export interface FeedExam {
  id: string
  title: string
  date: string
  exam_type: string
  room: string
  topics: string
  updated_at: string
  module: string | null
  module_code: string | null
}

export interface FeedEvent {
  id: string
  title: string
  type: string
  start_at: string
  end_at: string
  location: string
  lecturer: string
  notes: string
  recurrence: string
  recurrence_until: string | null
  updated_at: string
  module: string | null
  module_code: string | null
}

export interface FeedData {
  tasks: FeedTask[]
  exams: FeedExam[]
  events: FeedEvent[]
}

const EXAM_MINUTES = 90
const PRIORITY: Record<string, string> = { niedrig: "Niedrig", mittel: "Mittel", hoch: "Hoch", dringend: "Dringend" }

/** Escapes TEXT values (RFC 5545 3.3.11). */
export const escapeText = (v: string) => v.replace(/\\/g, "\\\\").replace(/;/g, "\\;").replace(/,/g, "\\,").replace(/\r?\n/g, "\\n")

/** Folds a content line to at most 75 octets (RFC 5545 3.1), never splitting a UTF-8 character. */
export function foldLine(line: string): string {
  const enc = new TextEncoder()
  const parts: string[] = []
  let cur = ""
  let size = 0
  for (const ch of line) {
    const n = enc.encode(ch).length
    if (size + n > (parts.length ? 74 : 75)) {
      parts.push(cur)
      cur = ""
      size = 0
    }
    cur += ch
    size += n
  }
  parts.push(cur)
  return parts.join("\r\n ")
}

/** 2026-12-20T10:00:00Z → 20261220T100000Z */
export const utcStamp = (iso: string) => new Date(iso).toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "")

/** 2026-12-20 → 20261220 */
const dateValue = (ymd: string) => ymd.slice(0, 10).replace(/-/g, "")

function nextDay(ymd: string): string {
  const [y, m, d] = ymd.slice(0, 10).split("-").map(Number)
  const n = new Date(Date.UTC(y, m - 1, d + 1))
  return n.toISOString().slice(0, 10).replace(/-/g, "")
}

const TZ = "Europe/Berlin"
const berlinParts = new Intl.DateTimeFormat("en-CA", {
  timeZone: TZ, year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit", hourCycle: "h23",
})

/** 2026-07-01T08:15:00Z → 20260701T101500 (wall-clock time in Berlin) */
export function berlinLocal(iso: string): string {
  const p = Object.fromEntries(berlinParts.formatToParts(new Date(iso)).map((x) => [x.type, x.value]))
  return `${p.year}${p.month}${p.day}T${p.hour}${p.minute}${p.second}`
}

const VTIMEZONE = [
  "BEGIN:VTIMEZONE", `TZID:${TZ}`, `X-LIC-LOCATION:${TZ}`,
  "BEGIN:DAYLIGHT", "TZOFFSETFROM:+0100", "TZOFFSETTO:+0200", "TZNAME:CEST", "DTSTART:19700329T020000", "RRULE:FREQ=YEARLY;BYMONTH=3;BYDAY=-1SU", "END:DAYLIGHT",
  "BEGIN:STANDARD", "TZOFFSETFROM:+0200", "TZOFFSETTO:+0100", "TZNAME:CET", "DTSTART:19701025T030000", "RRULE:FREQ=YEARLY;BYMONTH=10;BYDAY=-1SU", "END:STANDARD",
  "END:VTIMEZONE",
]

/** "Übungsblatt 7" + "Datenbanken" → "Übungsblatt 7 – Datenbanken" (module left out if the title already names it). */
export function withModule(title: string, module: string | null): string {
  if (!module || title.toLowerCase().includes(module.toLowerCase())) return title
  return `${title} – ${module}`
}

/** Adds "Abgabe: " / "Prüfung: " unless the title already starts with such a word. */
const label = (word: string, title: string) => (new RegExp(`^${word}`, "i").test(title) ? title : `${word}: ${title}`)

export function eventTitle(ev: Pick<FeedEvent, "title" | "type" | "module">): string {
  if (ev.type === "abgabe") return `📌 ${withModule(label("Abgabe", ev.title), ev.module)}`
  if (ev.type === "klausur") return `🎓 ${withModule(label("Klausur", ev.title), ev.module)}`
  return withModule(ev.title, ev.module)
}

export function buildFeed(data: FeedData, opts: { appUrl: string; name?: string }): string {
  const lines: string[] = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//StudyOS//Kalender-Abo//DE",
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    `X-WR-CALNAME:${escapeText(opts.name ?? "StudyOS")}`,
    "X-WR-CALDESC:Stundenplan\\, Abgaben\\, Aufgaben und Prüfungen aus StudyOS",
    `X-WR-TIMEZONE:${TZ}`,
    "REFRESH-INTERVAL;VALUE=DURATION:PT1H",
    "X-PUBLISHED-TTL:PT1H",
    ...VTIMEZONE,
  ]
  const event = (props: string[]) => lines.push("BEGIN:VEVENT", ...props, "END:VEVENT")

  for (const t of data.tasks) {
    const title = withModule(t.is_submission ? label("Abgabe", t.title) : t.title, t.module)
    const details = [
      t.module ? `Modul: ${t.module}` : "",
      `Priorität: ${PRIORITY[t.priority] ?? t.priority}`,
      t.description.trim(),
    ].filter(Boolean).join("\n")
    event([
      `UID:task-${t.id}@studyos`,
      `DTSTAMP:${utcStamp(t.updated_at)}`,
      `LAST-MODIFIED:${utcStamp(t.updated_at)}`,
      `DTSTART;VALUE=DATE:${dateValue(t.due_date)}`,
      `DTEND;VALUE=DATE:${nextDay(t.due_date)}`,
      `SUMMARY:${escapeText(`${t.is_submission ? "📌" : "📝"} ${title}`)}`,
      `DESCRIPTION:${escapeText(details)}`,
      `URL:${opts.appUrl}/aufgaben`,
      "TRANSP:TRANSPARENT",
      "CATEGORIES:StudyOS,Aufgabe",
      // Reminder at 9:00 the day before the due date.
      "BEGIN:VALARM", "ACTION:DISPLAY", `DESCRIPTION:${escapeText(`Morgen fällig: ${t.title}`)}`, "TRIGGER:-PT15H", "END:VALARM",
    ])
  }

  for (const e of data.exams) {
    const end = new Date(new Date(e.date).getTime() + EXAM_MINUTES * 60_000).toISOString()
    event([
      `UID:exam-${e.id}@studyos`,
      `DTSTAMP:${utcStamp(e.updated_at)}`,
      `LAST-MODIFIED:${utcStamp(e.updated_at)}`,
      `DTSTART:${utcStamp(e.date)}`,
      `DTEND:${utcStamp(end)}`,
      `SUMMARY:${escapeText(`🎓 ${withModule(label("Prüfung", e.title), e.module)}`)}`,
      ...(e.room ? [`LOCATION:${escapeText(e.room)}`] : []),
      `DESCRIPTION:${escapeText([e.module ? `Modul: ${e.module}` : "", e.topics.trim() ? `Themen:\n${e.topics.trim()}` : ""].filter(Boolean).join("\n"))}`,
      `URL:${opts.appUrl}/pruefungen`,
      "CATEGORIES:StudyOS,Prüfung",
      "BEGIN:VALARM", "ACTION:DISPLAY", `DESCRIPTION:${escapeText(`Prüfung morgen: ${e.title}`)}`, "TRIGGER:-P1D", "END:VALARM",
    ])
  }

  for (const ev of data.events) {
    const details = [
      ev.module ? `Modul: ${ev.module}` : "",
      ev.lecturer?.trim() ? `Dozent: ${ev.lecturer.trim()}` : "",
      ev.notes.trim(),
    ].filter(Boolean).join("\n")
    event([
      `UID:event-${ev.id}@studyos`,
      `DTSTAMP:${utcStamp(ev.updated_at)}`,
      `LAST-MODIFIED:${utcStamp(ev.updated_at)}`,
      `DTSTART;TZID=${TZ}:${berlinLocal(ev.start_at)}`,
      `DTEND;TZID=${TZ}:${berlinLocal(ev.end_at)}`,
      // UNTIL 21:59:59 UTC = end of that day in Berlin (summer time), never before the last occurrence.
      ...(ev.recurrence === "weekly" ? [`RRULE:FREQ=WEEKLY${ev.recurrence_until ? `;UNTIL=${dateValue(ev.recurrence_until)}T215959Z` : ""}`] : []),
      `SUMMARY:${escapeText(eventTitle(ev))}`,
      ...(ev.location ? [`LOCATION:${escapeText(ev.location)}`] : []),
      ...(details ? [`DESCRIPTION:${escapeText(details)}`] : []),
      `URL:${opts.appUrl}/${ev.recurrence === "weekly" ? "stundenplan" : "kalender"}`,
      "CATEGORIES:StudyOS",
    ])
  }

  lines.push("END:VCALENDAR")
  return lines.map(foldLine).join("\r\n") + "\r\n"
}

/** 32 random bytes as 64 hex characters: the secret part of the subscription link. */
export function newFeedToken(): string {
  const bytes = new Uint8Array(32)
  crypto.getRandomValues(bytes)
  return Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("")
}
