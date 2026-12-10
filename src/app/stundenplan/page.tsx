"use client"

import { Plus, Table2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Card, EmptyState, ModuleTag, Page, PageHeader } from "@/components/common"
import { WEEKDAYS } from "@/components/calendar/month-grid"
import { WeekGrid } from "@/components/calendar/week-grid"
import { addDays, fmtDate, fmtTime, startOfWeek } from "@/lib/dates"
import { useTable } from "@/lib/db/store"
import { occurrences } from "@/lib/events"
import { EVENT_TYPE } from "@/lib/meta"
import { openDialog } from "@/lib/ui"

export default function TimetablePage() {
  const { rows: events } = useTable("events")
  const { rows: modules } = useTable("modules")
  const weekly = events.filter((e) => e.recurrence === "weekly")
  const monday = startOfWeek(new Date())
  // Project every series onto this week so the grid shows the regular schedule even before/after its dates.
  const projected = weekly.map((e) => {
    const s = new Date(e.start_at)
    const offset = (s.getDay() + 6) % 7
    const start = addDays(monday, offset)
    start.setHours(s.getHours(), s.getMinutes(), 0, 0)
    const dur = new Date(e.end_at).getTime() - s.getTime()
    return { ...e, start_at: start.toISOString(), end_at: new Date(start.getTime() + dur).toISOString(), recurrence: "none" as const }
  })
  const occ = occurrences(projected, monday, addDays(monday, 7)).map((o) => ({ ...o, event: weekly.find((w) => w.id === o.event.id)! }))
  const weekend = occ.some((o) => o.start.getDay() % 6 === 0)
  const sorted = [...weekly].sort((a, b) => ((new Date(a.start_at).getDay() + 6) % 7) - ((new Date(b.start_at).getDay() + 6) % 7) || fmtTime(a.start_at).localeCompare(fmtTime(b.start_at)))

  const add = (start?: Date) => {
    const s = start ?? (() => { const d = new Date(monday); d.setHours(8, 15, 0, 0); return d })()
    openDialog({ kind: "event", initial: { recurrence: "weekly", start_at: s.toISOString(), end_at: new Date(s.getTime() + 90 * 60_000).toISOString() } })
  }

  return (
    <Page>
      <PageHeader title="Stundenplan" description="Deine wöchentlichen Veranstaltungen. Sie erscheinen automatisch im Kalender." actions={<Button onClick={() => add()}><Plus /> Veranstaltung</Button>} />
      {weekly.length === 0 ? (
        <EmptyState icon={Table2} title="Noch kein Stundenplan" text="Lege wöchentliche Vorlesungen, Übungen und Tutorien an." action={<Button size="sm" onClick={() => add()}><Plus /> Erste Veranstaltung</Button>} />
      ) : (
        <div className="space-y-4">
          <WeekGrid start={monday} days={weekend ? 7 : 5} items={occ} modules={modules} showDates={false} onItemClick={(o) => openDialog({ kind: "event", initial: o.event })} onSlotClick={add} />
          <Card title="Alle Veranstaltungen">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="text-left text-xs text-muted-foreground">
                  <tr className="border-b"><th className="py-2 font-normal">Tag</th><th className="font-normal">Zeit</th><th className="font-normal">Veranstaltung</th><th className="font-normal">Art</th><th className="font-normal">Raum</th><th className="font-normal">Dozent</th><th className="font-normal">Zeitraum</th></tr>
                </thead>
                <tbody>
                  {sorted.map((e) => (
                    <tr key={e.id} onClick={() => openDialog({ kind: "event", initial: e })} className="cursor-pointer border-b border-border/50 last:border-0 hover:bg-muted/30">
                      <td className="py-2.5">{WEEKDAYS[(new Date(e.start_at).getDay() + 6) % 7]}</td>
                      <td className="tabular-nums text-muted-foreground">{fmtTime(e.start_at)}–{fmtTime(e.end_at)}</td>
                      <td><div>{e.title}</div><ModuleTag module={modules.find((m) => m.id === e.module_id)} /></td>
                      <td className="text-muted-foreground">{EVENT_TYPE[e.type]}</td>
                      <td className="text-muted-foreground">{e.location}</td>
                      <td className="text-muted-foreground">{e.lecturer}</td>
                      <td className="text-xs text-muted-foreground">{fmtDate(e.start_at)}{e.recurrence_until ? ` – ${fmtDate(e.recurrence_until)}` : ""}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        </div>
      )}
    </Page>
  )
}
