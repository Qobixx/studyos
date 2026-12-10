import { addDays, parseDate, startOfDay } from "./dates.ts"
import type { CalendarEvent } from "./types.ts"

export interface Occurrence {
  event: CalendarEvent
  start: Date
  end: Date
}

/** Expands weekly series into concrete occurrences within [from, to). */
export function occurrences(events: CalendarEvent[], from: Date, to: Date): Occurrence[] {
  const out: Occurrence[] = []
  for (const event of events) {
    const start = new Date(event.start_at)
    const duration = new Date(event.end_at).getTime() - start.getTime()
    if (event.recurrence !== "weekly") {
      if (start < to && start.getTime() + duration > from.getTime()) out.push({ event, start, end: new Date(start.getTime() + duration) })
      continue
    }
    const until = event.recurrence_until ? addDays(parseDate(event.recurrence_until), 1) : to
    // jump to the first week that can overlap `from`
    const weeks = Math.max(0, Math.floor((startOfDay(from).getTime() - startOfDay(start).getTime()) / (7 * 86_400_000)))
    for (let s = addDays(start, weeks * 7); s < to && s < until; s = addDays(s, 7)) {
      if (s.getTime() + duration > from.getTime()) out.push({ event, start: s, end: new Date(s.getTime() + duration) })
    }
  }
  return out.sort((a, b) => a.start.getTime() - b.start.getTime())
}
