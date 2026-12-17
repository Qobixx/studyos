"use client"

import { useMemo, useState } from "react"
import { useRouter } from "next/navigation"
import { CalendarDays, ChevronLeft, ChevronRight, Plus } from "lucide-react"
import { Button } from "@/components/ui/button"
import { EmptyState, Page, PageHeader, Segmented } from "@/components/common"
import { MonthGrid, monthDays, type CalItem } from "@/components/calendar/month-grid"
import { WeekGrid } from "@/components/calendar/week-grid"
import { IcsImportButton } from "@/components/calendar/ics-import"
import { CalendarSubscribeButton } from "@/components/calendar/calendar-subscription"
import { addDays, fmtDate, fmtTime, isoDate, parseDate, startOfDay, startOfWeek } from "@/lib/dates"
import { useTable } from "@/lib/db/store"
import { occurrences, type Occurrence } from "@/lib/events"
import { openDialog } from "@/lib/ui"

type View = "tag" | "woche" | "monat" | "semester"

export default function CalendarPage() {
  const router = useRouter()
  const { rows: events } = useTable("events")
  const { rows: tasks } = useTable("tasks")
  const { rows: exams } = useTable("exams")
  const { rows: modules } = useTable("modules")
  const { rows: semesters } = useTable("semesters")
  const [view, setView] = useState<View>("woche")
  const [cursor, setCursor] = useState(() => startOfDay(new Date()))
  const color = (id: string | null) => modules.find((m) => m.id === id)?.color ?? "#8a90a2"
  const semester = semesters.find((s) => s.is_current)

  const range = useMemo(() => {
    if (view === "tag") return { from: cursor, to: addDays(cursor, 1) }
    if (view === "woche") return { from: startOfWeek(cursor), to: addDays(startOfWeek(cursor), 7) }
    if (view === "monat") { const d = monthDays(cursor); return { from: d[0], to: addDays(d[41], 1) } }
    return semester
      ? { from: parseDate(semester.start_date), to: addDays(parseDate(semester.end_date), 1) }
      : { from: startOfDay(new Date()), to: addDays(new Date(), 180) }
  }, [view, cursor, semester])

  const occ = useMemo(() => occurrences(events, range.from, range.to), [events, range])
  const openOcc = (o: Occurrence) => openDialog({ kind: "event", initial: o.event })

  const step = (dir: number) => {
    if (view === "tag") setCursor(addDays(cursor, dir))
    else if (view === "woche") setCursor(addDays(cursor, 7 * dir))
    else setCursor(new Date(cursor.getFullYear(), cursor.getMonth() + dir, 1))
  }
  const title = view === "tag"
    ? cursor.toLocaleDateString("de-DE", { weekday: "long", day: "numeric", month: "long", year: "numeric" })
    : view === "woche"
      ? `${fmtDate(isoDate(startOfWeek(cursor)))} – ${fmtDate(isoDate(addDays(startOfWeek(cursor), 6)), { day: "2-digit", month: "short", year: "numeric" })}`
      : view === "monat" ? cursor.toLocaleDateString("de-DE", { month: "long", year: "numeric" }) : semester?.name ?? "Nächste 6 Monate"

  const monthItems: CalItem[] = [
    ...occ.map((o) => ({ id: o.event.id + o.start.toISOString(), date: o.start, label: o.event.title, time: fmtTime(o.start.toISOString()), color: color(o.event.module_id), onClick: () => openOcc(o) })),
    ...tasks.filter((t) => t.due_date && !t.archived && t.status !== "erledigt").map((t) => ({ id: t.id, date: parseDate(t.due_date!), label: `${t.is_submission ? "Abgabe" : "Fällig"}: ${t.title}`, color: color(t.module_id), onClick: () => openDialog({ kind: "task", initial: t }) })),
    ...exams.map((e) => ({ id: e.id, date: new Date(e.date), label: e.title, time: fmtTime(e.date), color: "#f2555a", onClick: () => openDialog({ kind: "exam", initial: e }) })),
  ]
  const weeklyIds = new Set(occ.filter((o) => o.event.recurrence === "weekly").map((o) => o.event.id + o.start.toISOString()))
  // Deadlines and exams as all-day markers above the time grid
  const allDay = monthItems.filter((i) => !occ.some((o) => o.event.id + o.start.toISOString() === i.id) && i.date >= range.from && i.date < range.to)

  return (
    <Page>
      <PageHeader title="Kalender" description="Vorlesungen, Übungen, Abgaben, Klausuren und Lernsessions"
        actions={<>
          <IcsImportButton />
          <CalendarSubscribeButton />
          <Button onClick={() => openDialog({ kind: "event", initial: view === "tag" ? { start_at: new Date(cursor.getTime() + 10 * 3_600_000).toISOString() } : undefined })}><Plus /> Neuer Termin</Button>
        </>} />

      <div className="mb-4 flex flex-wrap items-center gap-2">
        <Button variant="outline" size="sm" onClick={() => setCursor(startOfDay(new Date()))}>Heute</Button>
        {view !== "semester" && (
          <>
            <Button variant="ghost" size="icon-sm" aria-label="Zurück" onClick={() => step(-1)}><ChevronLeft /></Button>
            <Button variant="ghost" size="icon-sm" aria-label="Weiter" onClick={() => step(1)}><ChevronRight /></Button>
          </>
        )}
        <h2 className="text-sm font-medium">{title}</h2>
        <div className="ml-auto">
          <Segmented<View> value={view} onChange={setView} options={[{ value: "tag", label: "Tag" }, { value: "woche", label: "Woche" }, { value: "monat", label: "Monat" }, { value: "semester", label: "Semester" }]} />
        </div>
      </div>

      {(view === "tag" || view === "woche") && allDay.length > 0 && (
        <div className="mb-3 flex flex-wrap gap-1.5">
          {allDay.map((i) => (
            <button key={i.id} onClick={i.onClick} className="rounded-md px-2 py-1 text-xs" style={{ background: `${i.color}22` }}>
              <span className="text-muted-foreground">{fmtDate(isoDate(i.date), { weekday: "short" })} · </span>{i.label}
            </button>
          ))}
        </div>
      )}

      {view === "monat" && <MonthGrid month={cursor} items={monthItems} onDayClick={(d) => openDialog({ kind: "event", initial: { start_at: new Date(d.getTime() + 10 * 3_600_000).toISOString() } })} />}
      {view === "woche" && <WeekGrid start={startOfWeek(cursor)} items={occ} modules={modules} onItemClick={openOcc} onSlotClick={(d) => openDialog({ kind: "event", initial: { start_at: d.toISOString() } })} />}
      {view === "tag" && <WeekGrid start={cursor} days={1} items={occ} modules={modules} onItemClick={openOcc} onSlotClick={(d) => openDialog({ kind: "event", initial: { start_at: d.toISOString() } })} />}
      {view === "semester" && <SemesterAgenda items={monthItems.filter((i) => !weeklyIds.has(i.id))} onEmpty={() => router.push("/stundenplan")} />}
      <p className="mt-3 text-xs text-muted-foreground">Tipp: Doppelklick auf einen freien Zeitslot legt einen Termin an. Wöchentliche Termine pflegst du im Stundenplan.</p>
    </Page>
  )
}

function SemesterAgenda({ items, onEmpty }: { items: CalItem[]; onEmpty: () => void }) {
  const byMonth = new Map<string, CalItem[]>()
  ;[...items].sort((a, b) => a.date.getTime() - b.date.getTime()).forEach((i) => {
    const k = i.date.toLocaleDateString("de-DE", { month: "long", year: "numeric" })
    byMonth.set(k, [...(byMonth.get(k) ?? []), i])
  })
  if (!items.length) return <EmptyState icon={CalendarDays} title="Keine Einträge im Semester" action={<Button size="sm" variant="outline" onClick={onEmpty}>Zum Stundenplan</Button>} />
  return (
    <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
      {[...byMonth].map(([month, list]) => (
        <section key={month} className="surface p-4">
          <h3 className="mb-3 text-sm font-medium">{month}</h3>
          <ul className="space-y-1">
            {list.map((i) => (
              <li key={i.id}>
                <button onClick={i.onClick} className="flex w-full items-center gap-3 rounded-lg px-2 py-1.5 text-left hover:bg-muted/40">
                  <span className="w-12 shrink-0 text-xs text-muted-foreground tabular-nums">{fmtDate(isoDate(i.date), { day: "2-digit", month: "2-digit" })}</span>
                  <span className="size-2 shrink-0 rounded-full" style={{ background: i.color }} />
                  <span className="truncate text-sm">{i.label}</span>
                </button>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  )
}
