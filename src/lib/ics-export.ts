// iCalendar (.ics) export for the calendar subscription (/api/calendar/<token>.ics).
// Tasks are all-day entries on their due date, exams and Abgabe/Klausur entries keep their times (UTC).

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
  notes: string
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

const prefix = (code: string | null, name: string | null) => (code || name ? `[${code || name}] ` : "")

export function buildFeed(data: FeedData, opts: { appUrl: string; name?: string }): string {
  const lines: string[] = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//StudyOS//Kalender-Abo//DE",
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    `X-WR-CALNAME:${escapeText(opts.name ?? "StudyOS")}`,
    "X-WR-CALDESC:Abgaben\\, Aufgaben und Prüfungen aus StudyOS",
    "X-WR-TIMEZONE:Europe/Berlin",
    "REFRESH-INTERVAL;VALUE=DURATION:PT1H",
    "X-PUBLISHED-TTL:PT1H",
  ]
  const event = (props: string[]) => lines.push("BEGIN:VEVENT", ...props, "END:VEVENT")

  for (const t of data.tasks) {
    const label = t.is_submission ? "Abgabe: " : ""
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
      `SUMMARY:${escapeText(`${prefix(t.module_code, t.module)}${label}${t.title}`)}`,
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
      `SUMMARY:${escapeText(`${prefix(e.module_code, e.module)}Prüfung: ${e.title}`)}`,
      ...(e.room ? [`LOCATION:${escapeText(e.room)}`] : []),
      `DESCRIPTION:${escapeText([e.module ? `Modul: ${e.module}` : "", e.topics.trim() ? `Themen:\n${e.topics.trim()}` : ""].filter(Boolean).join("\n"))}`,
      `URL:${opts.appUrl}/pruefungen`,
      "CATEGORIES:StudyOS,Prüfung",
      "BEGIN:VALARM", "ACTION:DISPLAY", `DESCRIPTION:${escapeText(`Prüfung morgen: ${e.title}`)}`, "TRIGGER:-P1D", "END:VALARM",
    ])
  }

  for (const ev of data.events) {
    event([
      `UID:event-${ev.id}@studyos`,
      `DTSTAMP:${utcStamp(ev.updated_at)}`,
      `LAST-MODIFIED:${utcStamp(ev.updated_at)}`,
      `DTSTART:${utcStamp(ev.start_at)}`,
      `DTEND:${utcStamp(ev.end_at)}`,
      `SUMMARY:${escapeText(`${prefix(ev.module_code, ev.module)}${ev.type === "klausur" ? "Klausur" : "Abgabe"}: ${ev.title}`)}`,
      ...(ev.location ? [`LOCATION:${escapeText(ev.location)}`] : []),
      ...(ev.notes.trim() ? [`DESCRIPTION:${escapeText(ev.notes.trim())}`] : []),
      `URL:${opts.appUrl}/kalender`,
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
