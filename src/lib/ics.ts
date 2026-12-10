// Minimal iCalendar (.ics) import: VEVENTs with SUMMARY, LOCATION, DESCRIPTION, DTSTART/DTEND
// and weekly RRULEs (UNTIL or COUNT).
// shortcut: TZID times are read as local time and other RRULEs (daily, monthly, BYDAY lists,
// EXDATE) import only their first occurrence; add a full RRULE library if university calendars need it.

import type { EventType } from "./types.ts"

export interface IcsEvent {
  title: string
  type: EventType
  start_at: string
  end_at: string
  location: string
  notes: string
  recurrence: "none" | "weekly"
  recurrence_until: string | null
}

const unescape = (v: string) => v.replace(/\\n/gi, "\n").replace(/\\([,;\\])/g, "$1")

/** Parses 20261014, 20261014T081500 (local) or 20261014T081500Z (UTC). */
export function parseIcsDate(v: string): { date: Date; allDay: boolean } | null {
  const m = /^(\d{4})(\d{2})(\d{2})(?:T(\d{2})(\d{2})(\d{2})?(Z)?)?$/.exec(v.trim())
  if (!m) return null
  const [, y, mo, d, h, mi, s, z] = m
  if (h === undefined) return { date: new Date(+y, +mo - 1, +d), allDay: true }
  const args = [+y, +mo - 1, +d, +h, +mi, +(s ?? 0)] as const
  return { date: z ? new Date(Date.UTC(...args)) : new Date(...args), allDay: false }
}

const ymd = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`

export function guessType(title: string): EventType {
  const t = title.toLowerCase()
  if (/klausur|prüfung|exam/.test(t)) return "klausur"
  if (/tutorium/.test(t)) return "tutorium"
  if (/übung|uebung|praktikum|lab/.test(t)) return "uebung"
  if (/abgabe|deadline/.test(t)) return "abgabe"
  if (/vorlesung|vl\b|lecture/.test(t)) return "vorlesung"
  return "persoenlich"
}

export function parseIcs(text: string): IcsEvent[] {
  const lines = text.replace(/\r\n?/g, "\n").replace(/\n[ \t]/g, "").split("\n")
  const out: IcsEvent[] = []
  let cur: Record<string, string> | null = null
  for (const line of lines) {
    if (line === "BEGIN:VEVENT") { cur = {}; continue }
    if (line === "END:VEVENT") {
      if (cur) {
        const ev = toEvent(cur)
        if (ev) out.push(ev)
      }
      cur = null
      continue
    }
    if (!cur) continue
    const i = line.indexOf(":")
    if (i < 0) continue
    const name = line.slice(0, i).split(";")[0].toUpperCase()
    if (!(name in cur)) cur[name] = line.slice(i + 1)
  }
  return out
}

function toEvent(p: Record<string, string>): IcsEvent | null {
  const start = p.DTSTART ? parseIcsDate(p.DTSTART) : null
  if (!start) return null
  const endParsed = p.DTEND ? parseIcsDate(p.DTEND) : null
  const end = endParsed?.date ?? new Date(start.date.getTime() + (start.allDay ? 86_400_000 : 3_600_000))
  const title = unescape(p.SUMMARY ?? "").trim() || "Termin"
  let recurrence: IcsEvent["recurrence"] = "none"
  let until: string | null = null
  const rule = Object.fromEntries((p.RRULE ?? "").split(";").filter(Boolean).map((kv) => kv.split("=") as [string, string]))
  if (rule.FREQ === "WEEKLY" && (!rule.INTERVAL || rule.INTERVAL === "1")) {
    recurrence = "weekly"
    if (rule.UNTIL) {
      const u = parseIcsDate(rule.UNTIL)
      until = u ? ymd(u.date) : null
    } else if (rule.COUNT) {
      until = ymd(new Date(start.date.getTime() + (Number(rule.COUNT) - 1) * 7 * 86_400_000))
    }
  }
  return {
    title, type: guessType(title), start_at: start.date.toISOString(), end_at: (end > start.date ? end : new Date(start.date.getTime() + 3_600_000)).toISOString(),
    location: unescape(p.LOCATION ?? ""), notes: unescape(p.DESCRIPTION ?? ""), recurrence, recurrence_until: until,
  }
}
