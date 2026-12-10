const DAY = 86_400_000

/** Local YYYY-MM-DD. */
export function isoDate(d: Date = new Date()): string {
  const p = (n: number) => String(n).padStart(2, "0")
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`
}

export function startOfDay(d: Date): Date {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate())
}

export function addDays(d: Date, n: number): Date {
  const r = new Date(d)
  r.setDate(r.getDate() + n)
  return r
}

/** Parses YYYY-MM-DD as a local date (Date() would read it as UTC). */
export function parseDate(s: string): Date {
  if (/^\d{4}-\d{2}-\d{2}$/.test(s)) {
    const [y, m, d] = s.split("-").map(Number)
    return new Date(y, m - 1, d)
  }
  return new Date(s)
}

/** Whole calendar days from today to the date (negative = past). */
export function daysUntil(s: string, now: Date = new Date()): number {
  return Math.round((startOfDay(parseDate(s)).getTime() - startOfDay(now).getTime()) / DAY)
}

export function relativeDay(s: string, now?: Date): string {
  const d = daysUntil(s, now)
  if (d === 0) return "heute"
  if (d === 1) return "morgen"
  if (d === -1) return "gestern"
  if (d < 0) return `seit ${-d} Tagen überfällig`
  return `in ${d} Tagen`
}

export const fmtDate = (s: string, opts: Intl.DateTimeFormatOptions = { day: "2-digit", month: "short" }) =>
  parseDate(s).toLocaleDateString("de-DE", opts)

export const fmtTime = (s: string) => new Date(s).toLocaleTimeString("de-DE", { hour: "2-digit", minute: "2-digit" })

export function startOfWeek(d: Date): Date {
  const r = startOfDay(d)
  r.setDate(r.getDate() - ((r.getDay() + 6) % 7)) // Monday
  return r
}

export function sameDay(a: Date, b: Date) {
  return isoDate(a) === isoDate(b)
}

export function fmtMinutes(min: number): string {
  const h = Math.floor(min / 60)
  const m = Math.round(min % 60)
  return h ? (m ? `${h} h ${m} min` : `${h} h`) : `${m} min`
}

/** ISO → value for <input type="datetime-local"> (local time). */
export function toLocalInput(iso: string): string {
  const d = new Date(iso)
  return `${isoDate(d)}T${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`
}
