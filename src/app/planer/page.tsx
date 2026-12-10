"use client"

import Link from "next/link"
import { useMemo, useState } from "react"
import { useRouter, useSearchParams } from "next/navigation"
import {
  DndContext, KeyboardSensor, MouseSensor, TouchSensor, pointerWithin, useDraggable, useSensor, useSensors, type DragEndEvent,
} from "@dnd-kit/core"
import {
  ArrowRight, BookOpen, CalendarClock, CheckCircle2, ChevronLeft, ChevronRight, CircleDashed, Coffee, Layers, Lightbulb, Moon, Plus, Target,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Card, ModuleTag, Page, PageHeader, Progress } from "@/components/common"
import { DAY_END, DAY_START, SLOT, Timeline, hhmm } from "@/components/planner/timeline"
import { useNow } from "@/components/timer/timer"
import { addDays, fmtDate, fmtMinutes, isoDate, parseDate } from "@/lib/dates"
import { deleteRow, insertRow, updateRow, useTable } from "@/lib/db/store"
import { occurrences } from "@/lib/events"
import { rankTasks, topicSuggestions } from "@/lib/priority"
import { cardStats } from "@/lib/srs"
import { setTaskStatus } from "@/lib/tasks"
import { setContext } from "@/lib/timer"
import { cn } from "@/lib/utils"
import type { NewRow, PlanItem } from "@/lib/types"

type Draft = Omit<NewRow<"plan_items">, "date" | "start_minute">

interface Suggestion {
  key: string
  draft: Draft
  title: string
  why: string[]
  icon: typeof Lightbulb
  moduleId?: string | null
}

function SuggestionCard({ s, onAdd }: { s: Suggestion; onAdd: () => void }) {
  const { attributes, listeners, setNodeRef, transform, isDragging } = useDraggable({ id: `sugg:${s.key}`, data: s.draft })
  return (
    <div ref={setNodeRef} style={transform ? { transform: `translate3d(${transform.x}px, ${transform.y}px, 0)` } : undefined}
      className={cn("group relative rounded-lg border bg-card p-2.5 text-[13px] shadow-sm", isDragging && "z-50 shadow-xl ring-1 ring-primary/40")}>
      <div {...attributes} {...listeners} className="absolute inset-0 cursor-grab touch-manipulation active:cursor-grabbing" aria-label={`${s.title} in den Tagesplan ziehen`} />
      <div className="pointer-events-none relative flex items-start gap-2 pr-7">
        <s.icon className="mt-0.5 size-3.5 shrink-0 text-muted-foreground" />
        <div className="min-w-0">
          <p className="font-medium leading-snug">{s.title}</p>
          {s.why.length > 0 && <p className="mt-0.5 text-[11px] text-muted-foreground">{s.why.join(" · ")}</p>}
          <p className="mt-0.5 text-[11px] text-muted-foreground tabular-nums">{s.draft.duration_minutes} min</p>
        </div>
      </div>
      <button onClick={onAdd} aria-label={`${s.title} zum Plan hinzufügen`} className="absolute top-2 right-2 grid size-6 place-items-center rounded-md text-muted-foreground hover:bg-muted hover:text-foreground">
        <Plus className="size-3.5" />
      </button>
    </div>
  )
}

export default function PlannerPage() {
  const params = useSearchParams()
  const router = useRouter()
  const date = params.get("date") ?? isoDate()
  const day = parseDate(date)
  const isToday = date === isoDate()
  const now = useNow(60_000)

  const { rows: plan } = useTable("plan_items")
  const { rows: tasks } = useTable("tasks")
  const { rows: modules } = useTable("modules")
  const { rows: exams } = useTable("exams")
  const { rows: events } = useTable("events")
  const { rows: pages } = useTable("knowledge_pages")
  const { rows: cards } = useTable("flashcards")
  const { rows: sessions } = useTable("study_sessions")
  const { rows: goals } = useTable("learning_goals")
  const [custom, setCustom] = useState("")

  const items = plan.filter((p) => p.date === date).sort((a, b) => a.start_minute - b.start_minute)
  const dayEvents = useMemo(() => occurrences(events, day, addDays(day, 1)), [events, date]) // eslint-disable-line react-hooks/exhaustive-deps -- day derives from date
  const ref = isToday ? new Date(now) : day
  const ranked = rankTasks(tasks, modules, exams, ref)
  const topics = topicSuggestions(pages, exams, ref)
  const dueCards = cardStats(cards, isToday ? new Date(now) : addDays(day, 1)).due
  const planned = new Set(items.map((i) => i.task_id ?? i.page_id))

  const suggestions: Suggestion[] = [
    ...topics.filter((t) => !planned.has(t.page.id)).slice(0, 3).map((t) => ({
      key: `topic:${t.page.id}`, icon: Lightbulb, title: `${t.page.title} lernen`, why: [t.text], moduleId: t.page.module_id,
      draft: { kind: "lernen" as const, title: `${t.page.title} lernen`, duration_minutes: t.minutes, module_id: t.page.module_id, page_id: t.page.id, task_id: null, done: false },
    })),
    ...(dueCards ? [{
      key: "cards", icon: Layers, title: `Karteikarten wiederholen (${dueCards} fällig)`, why: ["FSRS: heute fällig"],
      draft: { kind: "lernen" as const, title: "Karteikarten wiederholen", duration_minutes: Math.min(60, Math.max(15, Math.ceil(dueCards / 2 / 15) * 15)), module_id: null, page_id: null, task_id: null, done: false },
    }] : []),
    ...ranked.filter((r) => !planned.has(r.item.id)).slice(0, 6).map((r) => ({
      key: `task:${r.item.id}`, icon: CheckCircle2, title: r.item.title, why: r.reasons, moduleId: r.item.module_id,
      draft: { kind: "aufgabe" as const, title: r.item.title, duration_minutes: Math.min(180, Math.max(15, Math.round((r.item.estimated_minutes ?? 45) / 15) * 15)), module_id: r.item.module_id, task_id: r.item.id, page_id: null, done: false },
    })),
    {
      key: "pause", icon: Coffee, title: "Pause", why: [],
      draft: { kind: "pause" as const, title: "Pause", duration_minutes: 15, module_id: null, page_id: null, task_id: null, done: false },
    },
  ]

  /** First free 15-minute start after the last block (or now, for today). */
  const nextFree = (duration: number) => {
    const d = new Date(now)
    let t = Math.max(8 * 60, isToday ? Math.ceil((d.getHours() * 60 + d.getMinutes()) / 15) * 15 : 0)
    for (const i of items) if (i.start_minute < t + duration && i.start_minute + i.duration_minutes > t) t = i.start_minute + i.duration_minutes
    return Math.min(t, DAY_END - duration)
  }
  const add = (draft: Draft, start = nextFree(draft.duration_minutes)) => insertRow("plan_items", { ...draft, date, start_minute: Math.max(DAY_START, start) })

  const sensors = useSensors(useSensor(MouseSensor, { activationConstraint: { distance: 5 } }), useSensor(TouchSensor, { activationConstraint: { delay: 250, tolerance: 8 } }), useSensor(KeyboardSensor))
  const onDragEnd = ({ active, over, delta }: DragEndEvent) => {
    const id = String(active.id)
    if (id.startsWith("item:")) {
      const item = items.find((i) => i.id === id.slice(5))
      if (!item) return
      const start = Math.min(DAY_END - SLOT / 2, Math.max(DAY_START, item.start_minute + Math.round(delta.y / 30) * SLOT))
      if (start !== item.start_minute) void updateRow("plan_items", item.id, { start_minute: start })
    } else if (over && String(over.id).startsWith("slot:")) {
      void add(active.data.current as Draft, Number(String(over.id).slice(5)))
    }
  }

  const toggle = async (i: PlanItem) => {
    await updateRow("plan_items", i.id, { done: !i.done })
    const task = tasks.find((t) => t.id === i.task_id)
    if (!i.done && task && task.status !== "erledigt") await setTaskStatus(task, "erledigt")
  }
  const startSession = (i: PlanItem) => {
    setContext({ moduleId: i.module_id, taskId: i.task_id, goal: i.title })
    router.push("/study-mode")
  }

  // Tagesabschluss
  const doneTasks = tasks.filter((t) => t.completed_at && isoDate(new Date(t.completed_at)) === date)
  const learned = sessions.filter((s) => isoDate(new Date(s.started_at)) === date).reduce((a, s) => a + s.duration_minutes, 0)
  const plannedStudy = items.filter((i) => i.kind !== "pause").reduce((a, i) => a + i.duration_minutes, 0)
  const open = items.filter((i) => !i.done && i.kind !== "pause")
  const tomorrow = rankTasks(tasks, modules, exams, addDays(day, 1)).filter((r) => !open.some((o) => o.task_id === r.item.id)).slice(0, 3)
  const dueToday = tasks.filter((t) => t.due_date === date && t.status !== "erledigt")
  const examsToday = exams.filter((e) => isoDate(new Date(e.date)) === date)
  const activeGoals = goals.filter((g) => !g.achieved_at).sort((a, b) => (a.target_date ?? "9").localeCompare(b.target_date ?? "9")).slice(0, 3)

  const moveOpenToTomorrow = async () => {
    const next = isoDate(addDays(day, 1))
    for (const i of open) await updateRow("plan_items", i.id, { date: next })
  }
  const go = (d: Date) => router.push(`/planer${isoDate(d) === isoDate() ? "" : `?date=${isoDate(d)}`}`)

  return (
    <Page className="max-w-[1500px]">
      <PageHeader
        title="Daily Planner"
        description={fmtDate(date, { weekday: "long", day: "numeric", month: "long", year: "numeric" })}
        actions={
          <div className="flex items-center gap-1">
            <Button variant="ghost" size="icon" aria-label="Vorheriger Tag" onClick={() => go(addDays(day, -1))}><ChevronLeft /></Button>
            <Button variant={isToday ? "secondary" : "outline"} size="sm" onClick={() => go(new Date())}>Heute</Button>
            <Button variant="ghost" size="icon" aria-label="Nächster Tag" onClick={() => go(addDays(day, 1))}><ChevronRight /></Button>
          </div>
        }
      />
      <DndContext sensors={sensors} collisionDetection={pointerWithin} onDragEnd={onDragEnd}>
        <div className="grid gap-4 lg:grid-cols-[300px_minmax(0,1fr)] xl:grid-cols-[300px_minmax(0,1fr)_320px]">
          <aside className="space-y-3">
            <div>
              <p className="mb-1 text-sm font-medium">Vorschläge</p>
              <p className="text-xs text-muted-foreground">Regelbasiert aus Fristen, Priorität, Aufwand, Prüfungen und deinem Wissensstand. In den Plan ziehen (am Handy gedrückt halten) oder mit + einfügen. Tippe auf einen Block, um Zeit und Dauer einzustellen.</p>
            </div>
            <div className="space-y-2">
              {suggestions.map((s) => <SuggestionCard key={s.key} s={s} onAdd={() => void add(s.draft)} />)}
            </div>
            <form className="flex gap-2" onSubmit={(e) => {
              e.preventDefault()
              if (!custom.trim()) return
              void add({ kind: "lernen", title: custom.trim(), duration_minutes: 45, module_id: null, page_id: null, task_id: null, done: false })
              setCustom("")
            }}>
              <Input value={custom} onChange={(e) => setCustom(e.target.value)} placeholder="Eigener Lernblock…" aria-label="Eigener Lernblock" />
              <Button type="submit" size="icon" variant="outline" aria-label="Lernblock hinzufügen"><Plus /></Button>
            </form>
          </aside>

          <div className="min-w-0 space-y-3">
            {(dueToday.length > 0 || examsToday.length > 0) && (
              <div className="surface flex flex-wrap items-center gap-x-4 gap-y-1 px-4 py-2.5 text-[13px]">
                <CalendarClock className="size-4 text-warning" />
                {examsToday.map((e) => <span key={e.id} className="font-medium text-destructive">{e.title}</span>)}
                {dueToday.map((t) => <span key={t.id}>Abgabe: {t.title}</span>)}
              </div>
            )}
            <Timeline items={items} events={dayEvents} modules={modules} isToday={isToday}
              onToggle={(i) => void toggle(i)} onResize={(i, dlt) => void updateRow("plan_items", i.id, { duration_minutes: Math.max(15, Math.min(240, i.duration_minutes + dlt)) })}
              onDelete={(i) => void deleteRow("plan_items", i.id)} onStart={startSession} />
          </div>

          <div className="space-y-4 lg:col-span-2 xl:col-span-1">
            <Card title="Tagesabschluss" icon={Moon}>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <p className="text-xs text-muted-foreground">Gelernt</p>
                  <p className="text-lg font-semibold tabular-nums">{fmtMinutes(learned)}</p>
                  {plannedStudy > 0 && <p className="text-[11px] text-muted-foreground">von {fmtMinutes(plannedStudy)} geplant</p>}
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">Plan erledigt</p>
                  <p className="text-lg font-semibold tabular-nums">{items.filter((i) => i.done).length} / {items.filter((i) => i.kind !== "pause").length}</p>
                </div>
              </div>
              {plannedStudy > 0 && <Progress className="mt-3" value={Math.min(100, (learned / plannedStudy) * 100)} />}

              <p className="mt-4 mb-1 flex items-center gap-1.5 text-xs font-medium text-muted-foreground"><CheckCircle2 className="size-3.5" /> Erledigt</p>
              {doneTasks.length || items.some((i) => i.done) ? (
                <ul className="space-y-0.5 text-[13px]">
                  {doneTasks.map((t) => <li key={t.id} className="truncate">✓ {t.title}</li>)}
                  {items.filter((i) => i.done && !doneTasks.some((t) => t.id === i.task_id)).map((i) => <li key={i.id} className="truncate">✓ {i.title}</li>)}
                </ul>
              ) : <p className="text-[13px] text-muted-foreground">Noch nichts abgehakt.</p>}

              <p className="mt-4 mb-1 flex items-center gap-1.5 text-xs font-medium text-muted-foreground"><CircleDashed className="size-3.5" /> Noch offen</p>
              {open.length ? (
                <>
                  <ul className="space-y-0.5 text-[13px]">{open.map((i) => <li key={i.id} className="truncate">{hhmm(i.start_minute)} · {i.title}</li>)}</ul>
                  <Button size="xs" variant="ghost" className="mt-1" onClick={() => void moveOpenToTomorrow()}>Auf morgen verschieben <ArrowRight /></Button>
                </>
              ) : <p className="text-[13px] text-muted-foreground">Nichts offen.</p>}

              <p className="mt-4 mb-1 flex items-center gap-1.5 text-xs font-medium text-muted-foreground"><ArrowRight className="size-3.5" /> Morgen angehen</p>
              <ul className="space-y-1 text-[13px]">
                {tomorrow.map((r) => (
                  <li key={r.item.id} className="flex items-center gap-2">
                    <span className="min-w-0 flex-1 truncate">{r.item.title}</span>
                    <ModuleTag module={modules.find((m) => m.id === r.item.module_id)} />
                  </li>
                ))}
                {!tomorrow.length && <li className="text-muted-foreground">Keine offenen Aufgaben.</li>}
              </ul>
            </Card>

            <Card title="Lernziele" icon={Target} action={<Link href="/ziele" className="text-xs text-muted-foreground hover:text-foreground">Alle</Link>}>
              {activeGoals.length ? (
                <ul className="space-y-3">
                  {activeGoals.map((g) => (
                    <li key={g.id}>
                      <div className="flex items-center justify-between gap-2 text-[13px]"><span className="truncate">{g.title}</span>{g.target_date && <span className="shrink-0 text-[11px] text-muted-foreground">bis {fmtDate(g.target_date)}</span>}</div>
                      <Progress className="mt-1.5" value={g.progress} color={modules.find((m) => m.id === g.module_id)?.color} />
                    </li>
                  ))}
                </ul>
              ) : <p className="text-[13px] text-muted-foreground">Keine aktiven Lernziele.</p>}
            </Card>
            <Button variant="outline" className="w-full" asChild><Link href="/study-mode"><BookOpen /> Study Mode öffnen</Link></Button>
          </div>
        </div>
      </DndContext>
    </Page>
  )
}
