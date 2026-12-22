"use client"

import Link from "next/link"
import { motion } from "framer-motion"
import {
  AlertTriangle, ArrowUpRight, BookMarked, CalendarClock, CalendarPlus, CheckCircle2, CheckSquare, Clock, Flame, Lightbulb,
  NotebookPen, Sparkles, Target, Upload, type LucideIcon,
} from "lucide-react"
import { Badge, Card, EmptyState, ModuleIcon, ModuleTag, PriorityBadge, Progress } from "@/components/common"
import { addDays, daysUntil, fmtDate, fmtMinutes, fmtTime, isoDate, relativeDay, startOfDay, startOfWeek } from "@/lib/dates"
import { fileKind } from "@/lib/files"
import type { Occurrence } from "@/lib/events"
import type { Scored, StudySuggestion } from "@/lib/priority"
import { openDialog } from "@/lib/ui"
import { cn } from "@/lib/utils"
import type { Exam, Module, Note, StudyDocument, StudySession, Subtask, Task } from "@/lib/types"
import { UnderstandingBar } from "@/components/understanding"
import { moduleLectureFiles } from "@/lib/understanding"

export function StatCard({ label, value, hint, icon: Icon, tone, href, delay = 0 }: {
  label: string; value: string | number; hint?: string; icon: LucideIcon; tone?: "danger" | "warning"; href: string; delay?: number
}) {
  return (
    <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay, duration: 0.3 }}>
      <Link href={href} className="surface surface-hover group block p-4 hover:-translate-y-0.5">
        <div className="flex items-center justify-between">
          <span className="text-xs text-muted-foreground">{label}</span>
          <Icon className={cn("size-4 text-muted-foreground/70 transition-colors group-hover:text-primary", tone === "danger" && "text-destructive", tone === "warning" && "text-warning")} />
        </div>
        <p className="mt-2 text-2xl font-semibold tracking-tight tabular-nums">{value}</p>
        {hint && <p className="mt-0.5 truncate text-xs text-muted-foreground">{hint}</p>}
      </Link>
    </motion.div>
  )
}

export function TodaysFocus({ ranked, suggestions, overdue, nextSession, modules }: {
  ranked: Scored<Task>[]; suggestions: StudySuggestion[]; overdue: Task[]; nextSession?: Occurrence; modules: Module[]
}) {
  const mod = (id: string | null) => modules.find((m) => m.id === id)
  const top = ranked.slice(0, 5)
  return (
    <Card title="Today's Focus" icon={Target} className="relative overflow-hidden" action={<span className="text-[11px] text-muted-foreground">regelbasiert priorisiert</span>}>
      <div className="pointer-events-none absolute -top-24 -right-24 size-64 rounded-full bg-primary/10 blur-3xl" />
      {overdue.length > 0 && (
        <Link href="/aufgaben" className="mb-4 flex items-center gap-2 rounded-lg border border-destructive/20 bg-destructive/8 px-3 py-2 text-sm text-destructive">
          <AlertTriangle className="size-4" />
          {overdue.length === 1 ? "1 Aufgabe ist überfällig" : `${overdue.length} Aufgaben sind überfällig`}
          <ArrowUpRight className="ml-auto size-3.5" />
        </Link>
      )}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-[1.3fr_1fr]">
        <div>
          <p className="mb-2 text-xs font-medium text-muted-foreground">Was muss ich heute erledigen?</p>
          {top.length === 0 ? (
            <EmptyState icon={CheckCircle2} title="Keine offenen Aufgaben" text="Lege eine Aufgabe an, um deinen Fokus zu planen." />
          ) : (
            <ol className="space-y-1">
              {top.map(({ item: t, reasons }, i) => (
                <li key={t.id}>
                  <button onClick={() => openDialog({ kind: "task", initial: t })} className="group flex w-full items-start gap-3 rounded-lg px-2 py-2 text-left transition-colors hover:bg-muted/50">
                    <span className={cn("mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-md text-[11px] font-semibold tabular-nums", i === 0 ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground")}>{i + 1}</span>
                    <span className="min-w-0 flex-1">
                      <span className="flex items-center gap-2">
                        <span className="truncate text-sm">{t.title}</span>
                        {t.is_submission && <Badge className="bg-primary/10 text-primary">Abgabe</Badge>}
                      </span>
                      <span className="mt-0.5 flex flex-wrap items-center gap-x-2 text-xs text-muted-foreground">
                        <ModuleTag module={mod(t.module_id)} />
                        {reasons.length > 0 && <span>· {reasons.join(" · ")}</span>}
                      </span>
                    </span>
                  </button>
                </li>
              ))}
            </ol>
          )}
        </div>
        <div className="space-y-3">
          <p className="text-xs font-medium text-muted-foreground">Was sollte ich heute lernen?</p>
          {suggestions.length === 0 ? (
            <p className="rounded-lg border border-dashed p-3 text-xs text-muted-foreground">Keine Prüfung in den nächsten 3 Wochen. Trage Prüfungen ein, um Lernvorschläge zu erhalten.</p>
          ) : (
            suggestions.slice(0, 2).map((s) => (
              <div key={s.exam.id} className="rounded-xl border bg-gradient-to-br from-primary/10 to-transparent p-3">
                <div className="mb-1 flex items-center gap-2 text-xs font-medium text-primary">
                  <Lightbulb className="size-3.5" /> {s.minutes} min empfohlen
                </div>
                <p className="text-[13px] leading-relaxed text-foreground/90">{s.text}</p>
              </div>
            ))
          )}
          <div className="flex items-center gap-3 rounded-xl border p-3">
            <CalendarClock className="size-4 shrink-0 text-muted-foreground" />
            {nextSession ? (
              <div className="min-w-0 text-[13px]">
                <p className="truncate">{nextSession.event.title}</p>
                <p className="text-xs text-muted-foreground">{relativeDay(isoDate(nextSession.start))}, {fmtTime(nextSession.start.toISOString())} Uhr{nextSession.event.location && ` · ${nextSession.event.location}`}</p>
              </div>
            ) : (
              <button className="text-left text-[13px] text-muted-foreground hover:text-foreground" onClick={() => openDialog({ kind: "event", initial: { type: "lernsession", title: "Lernsession" } })}>
                Keine Lernsession geplant – jetzt planen
              </button>
            )}
          </div>
        </div>
      </div>
    </Card>
  )
}

export interface Deadline {
  id: string
  title: string
  module?: Module
  date: string
  kind: "Abgabe" | "Aufgabe" | "Prüfung"
  priority?: Task["priority"]
  progress: number
  onOpen: () => void
}

export function UpcomingDeadlines({ items }: { items: Deadline[] }) {
  return (
    <Card title="Upcoming Deadlines" icon={Clock} action={<Link href="/aufgaben" className="text-xs text-muted-foreground hover:text-foreground">Alle</Link>}>
      {items.length === 0 ? (
        <EmptyState icon={CheckCircle2} title="Keine anstehenden Deadlines" text="In den nächsten 14 Tagen ist nichts fällig." />
      ) : (
        <ul className="-mx-2 divide-y divide-border/60">
          {items.map((d) => {
            const days = daysUntil(d.date)
            return (
              <li key={d.id}>
                <button onClick={d.onOpen} className="grid w-full grid-cols-[1fr_auto] items-center gap-3 rounded-lg px-2 py-2.5 text-left hover:bg-muted/40">
                  <span className="min-w-0">
                    <span className="flex items-center gap-2">
                      <span className="truncate text-sm">{d.title}</span>
                      <Badge className={d.kind === "Prüfung" ? "bg-violet-400/10 text-violet-300" : "bg-muted text-muted-foreground"}>{d.kind}</Badge>
                      {d.priority && <PriorityBadge priority={d.priority} />}
                    </span>
                    <span className="mt-1 flex items-center gap-3">
                      <ModuleTag module={d.module} />
                      <Progress value={d.progress} color={d.module?.color} className="h-1 max-w-24" />
                      <span className="text-[11px] text-muted-foreground tabular-nums">{Math.round(d.progress)}&nbsp;%</span>
                    </span>
                  </span>
                  <span className="text-right">
                    <span className={cn("block text-sm font-medium tabular-nums", days <= 1 ? "text-destructive" : days <= 3 ? "text-warning" : "text-foreground")}>
                      {days === 0 ? "Heute" : days === 1 ? "Morgen" : `${days} Tage`}
                    </span>
                    <span className="block text-xs text-muted-foreground">{fmtDate(d.date, { weekday: "short", day: "2-digit", month: "short" })}</span>
                  </span>
                </button>
              </li>
            )
          })}
        </ul>
      )}
    </Card>
  )
}

export function ModuleCards({ modules, tasks, exams, docs }: { modules: Module[]; tasks: Task[]; exams: Exam[]; docs: StudyDocument[] }) {
  if (!modules.length) {
    return (
      <Card title="Meine Module" icon={BookMarked}>
        <EmptyState icon={BookMarked} title="Noch keine Module" text="Lege dein erstes Modul an." action={<button className="text-sm text-primary" onClick={() => openDialog({ kind: "module" })}>Modul anlegen</button>} />
      </Card>
    )
  }
  return (
    <div>
      <div className="mb-3 flex items-center justify-between">
        <h2 className="text-sm font-medium">Meine Module</h2>
        <Link href="/module" className="text-xs text-muted-foreground hover:text-foreground">Alle Module</Link>
      </div>
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {modules.map((m, i) => {
          const open = tasks.filter((t) => t.module_id === m.id && t.status !== "erledigt" && !t.archived)
          const next = [
            ...open.filter((t) => t.due_date && daysUntil(t.due_date) >= 0).map((t) => ({ title: t.title, date: t.due_date! })),
            ...exams.filter((e) => e.module_id === m.id && daysUntil(e.date) >= 0).map((e) => ({ title: e.title, date: e.date })),
          ].sort((a, b) => a.date.localeCompare(b.date))[0]
          return (
            <motion.div key={m.id} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.03 * i }}>
              <Link href={`/module/${m.id}`} className="surface surface-hover group relative block overflow-hidden p-4 hover:-translate-y-0.5">
                <div className="pointer-events-none absolute inset-x-0 top-0 h-px opacity-60" style={{ background: `linear-gradient(90deg, transparent, ${m.color}, transparent)` }} />
                <div className="flex items-start gap-3">
                  <ModuleIcon module={m} />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium">{m.name}</p>
                    <p className="text-xs text-muted-foreground">{m.code}{m.ects ? ` · ${m.ects} ECTS` : ""}</p>
                  </div>
                  <ArrowUpRight className="size-4 text-muted-foreground opacity-0 transition-opacity group-hover:opacity-100" />
                </div>
                <div className="mt-4 flex items-center gap-2">
                  <Progress value={m.progress} color={m.color} />
                  <span className="text-xs tabular-nums text-muted-foreground">{m.progress}&nbsp;%</span>
                </div>
                <div className="mt-3"><UnderstandingBar files={moduleLectureFiles(docs, m.id)} compact /></div>
                <div className="mt-3 flex items-center justify-between gap-2 text-xs text-muted-foreground">
                  <span className="shrink-0">{open.length} offen</span>
                  <span className="truncate">{next ? `${next.title.length > 22 ? `${next.title.slice(0, 22)}…` : next.title} · ${relativeDay(next.date.slice(0, 10))}` : "keine Deadline"}</span>
                </div>
              </Link>
            </motion.div>
          )
        })}
      </div>
    </div>
  )
}


/** Consecutive days with a study session, counting back from today (or yesterday). */
export function streak(sessions: StudySession[]): number {
  const days = new Set(sessions.map((s) => isoDate(new Date(s.started_at))))
  let d = startOfDay(new Date())
  if (!days.has(isoDate(d))) d = addDays(d, -1)
  let n = 0
  while (days.has(isoDate(d))) { n++; d = addDays(d, -1) }
  return n
}

export function StreakCard({ sessions, tasks }: { sessions: StudySession[]; tasks: Task[] }) {
  const n = streak(sessions)
  const today = startOfDay(new Date())
  const weeks = 12
  const start = addDays(startOfWeek(today), -(weeks - 1) * 7) // columns = weeks (Mo–So), last column = this week
  const activity = new Map<string, number>()
  sessions.forEach((s) => { const k = isoDate(new Date(s.started_at)); activity.set(k, (activity.get(k) ?? 0) + s.duration_minutes) })
  tasks.forEach((t) => { if (t.completed_at) { const k = isoDate(new Date(t.completed_at)); activity.set(k, (activity.get(k) ?? 0) + 30) } })
  const cells = Array.from({ length: weeks * 7 }, (_, i) => addDays(start, i))
  return (
    <Card title="Lernserie & Aktivität" icon={Flame}>
      <div className="flex items-baseline gap-2">
        <span className="text-3xl font-semibold tabular-nums">{n}</span>
        <span className="text-sm text-muted-foreground">{n === 1 ? "Tag in Folge" : "Tage in Folge"}</span>
      </div>
      <div className="mt-4 grid grid-flow-col grid-rows-7 gap-[3px]" aria-label="Aktivität der letzten 12 Wochen">
        {cells.map((d) => {
          const v = activity.get(isoDate(d)) ?? 0
          const level = d > today ? -1 : v === 0 ? 0 : v < 30 ? 1 : v < 60 ? 2 : v < 120 ? 3 : 4
          return (
            <span
              key={isoDate(d)}
              title={`${fmtDate(isoDate(d))}: ${v ? fmtMinutes(v) : "keine Aktivität"}`}
              className={cn("aspect-square rounded-[3px]", level < 0 && "opacity-0", level === 0 && "bg-muted")}
              style={level > 0 ? { background: `color-mix(in oklch, var(--primary) ${[0, 30, 55, 78, 100][level]}%, transparent)` } : undefined}
            />
          )
        })}
      </div>
      <p className="mt-2 text-[11px] text-muted-foreground">Lernsessions und erledigte Aufgaben, letzte 12 Wochen</p>
    </Card>
  )
}

export function NextExamCard({ exam, module }: { exam?: Exam; module?: Module }) {
  if (!exam) {
    return (
      <Card title="Nächste Prüfung" icon={BookMarked}>
        <EmptyState icon={BookMarked} title="Keine Prüfung eingetragen" action={<button className="text-sm text-primary" onClick={() => openDialog({ kind: "exam" })}>Prüfung eintragen</button>} />
      </Card>
    )
  }
  const days = daysUntil(exam.date)
  return (
    <Card title="Nächste Prüfung" icon={BookMarked} className="relative overflow-hidden">
      <div className="pointer-events-none absolute -right-10 -bottom-16 size-48 rounded-full blur-3xl" style={{ background: `${module?.color ?? "#7072ff"}30` }} />
      <div className="flex items-end justify-between gap-3">
        <div className="min-w-0">
          <p className="truncate font-medium">{exam.title}</p>
          <p className="text-xs text-muted-foreground">{fmtDate(exam.date, { weekday: "long", day: "2-digit", month: "long" })} · {fmtTime(exam.date)} Uhr{exam.room && ` · ${exam.room}`}</p>
        </div>
        <div className="text-right">
          <p className="text-3xl font-semibold tabular-nums">{days}</p>
          <p className="text-xs text-muted-foreground">{days === 1 ? "Tag" : "Tage"}</p>
        </div>
      </div>
      <div className="mt-4 flex items-center gap-2">
        <Progress value={exam.progress} color={module?.color} />
        <span className="text-xs tabular-nums text-muted-foreground">{exam.progress}&nbsp;%</span>
      </div>
      <Link href="/pruefungen" className="mt-3 inline-flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground">Prüfungsvorbereitung <ArrowUpRight className="size-3" /></Link>
    </Card>
  )
}

export function RecentList({ notes, docs, modules }: { notes: Note[]; docs: StudyDocument[]; modules: Module[] }) {
  const mod = (id: string | null) => modules.find((m) => m.id === id)
  return (
    <Card title="Zuletzt bearbeitet" icon={NotebookPen}>
      <div className="space-y-4">
        <div>
          <p className="mb-1.5 text-[11px] font-medium tracking-wide text-muted-foreground uppercase">Notizen</p>
          {notes.length === 0 ? <p className="text-xs text-muted-foreground">Noch keine Notizen.</p> : (
            <ul className="-mx-2">
              {notes.map((n) => (
                <li key={n.id}>
                  <Link href={`/notizen?note=${n.id}`} className="flex items-center justify-between gap-2 rounded-lg px-2 py-1.5 text-sm hover:bg-muted/40">
                    <span className="truncate">{n.title}</span>
                    <ModuleTag module={mod(n.module_id)} />
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </div>
        <div>
          <p className="mb-1.5 text-[11px] font-medium tracking-wide text-muted-foreground uppercase">Dokumente</p>
          {docs.length === 0 ? <p className="text-xs text-muted-foreground">Noch keine Dateien.</p> : (
            <ul className="-mx-2">
              {docs.map((d) => (
                <li key={d.id}>
                  <Link href={`/dateien?file=${d.id}`} className="flex items-center justify-between gap-2 rounded-lg px-2 py-1.5 text-sm hover:bg-muted/40">
                    <span className="truncate">{d.name}</span>
                    <span className="shrink-0 text-[11px] text-muted-foreground uppercase">{fileKind(d) === "other" ? d.name.split(".").pop() : fileKind(d)}</span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </Card>
  )
}

export function QuickActions() {
  const actions: { label: string; icon: LucideIcon; run: () => void; key?: string }[] = [
    { label: "Aufgabe", icon: CheckSquare, run: () => openDialog({ kind: "task" }), key: "C" },
    { label: "Notiz", icon: NotebookPen, run: () => openDialog({ kind: "note" }), key: "N" },
    { label: "Datei", icon: Upload, run: () => openDialog({ kind: "upload" }), key: "U" },
    { label: "Termin", icon: CalendarPlus, run: () => openDialog({ kind: "event" }) },
    { label: "Prüfung", icon: BookMarked, run: () => openDialog({ kind: "exam" }) },
    { label: "Suchen", icon: Sparkles, run: () => openDialog({ kind: "palette" }), key: "⌘K" },
  ]
  return (
    <Card title="Quick Actions" icon={Sparkles}>
      <div className="grid grid-cols-3 gap-2">
        {actions.map((a) => (
          <button key={a.label} onClick={a.run} className="group flex flex-col items-center gap-1.5 rounded-xl border bg-muted/20 px-2 py-3 text-xs transition-colors hover:border-primary/30 hover:bg-primary/5">
            <a.icon className="size-4 text-muted-foreground transition-colors group-hover:text-primary" />
            {a.label}
            {a.key && <span className="kbd">{a.key}</span>}
          </button>
        ))}
      </div>
    </Card>
  )
}

export const subtaskProgress = (task: Task, subtasks: Subtask[]) => {
  if (task.status === "erledigt") return 100
  const own = subtasks.filter((s) => s.task_id === task.id)
  if (own.length) return (own.filter((s) => s.done).length / own.length) * 100
  return { offen: 0, in_bearbeitung: 50, erledigt: 100 }[task.status] ?? 50
}
