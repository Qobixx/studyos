"use client"

import { useMemo } from "react"
import { useRouter } from "next/navigation"
import { BookMarked, CalendarClock, CheckCircle2, GraduationCap, ListTodo, Timer } from "lucide-react"
import { Page, Skeleton } from "@/components/common"
import {
  ModuleCards, NextExamCard, QuickActions, RecentList, StatCard, StreakCard, TodaysFocus, UpcomingDeadlines, subtaskProgress, type Deadline,
} from "@/components/dashboard/widgets"
import dynamic from "next/dynamic"

// Recharts is large; load the chart after the rest of the dashboard.
const StudyTimeChart = dynamic(() => import("@/components/dashboard/study-chart").then((m) => m.StudyTimeChart), { ssr: false, loading: () => <Skeleton className="h-60" /> })
import { addDays, daysUntil, fmtMinutes, startOfDay, startOfWeek } from "@/lib/dates"
import { useTable } from "@/lib/db/store"
import { occurrences } from "@/lib/events"
import { rankTasks, studySuggestions } from "@/lib/priority"
import { openDialog } from "@/lib/ui"

function greeting(h: number) {
  return h < 11 ? "Guten Morgen" : h < 18 ? "Guten Tag" : "Guten Abend"
}

export default function Dashboard() {
  const router = useRouter()
  const modules = useTable("modules")
  const { rows: tasks } = useTable("tasks")
  const { rows: subtasks } = useTable("subtasks")
  const { rows: exams } = useTable("exams")
  const { rows: lectures } = useTable("lectures")
  const { rows: events } = useTable("events")
  const { rows: sessions } = useTable("study_sessions")
  const { rows: notes } = useTable("notes")
  const { rows: docs } = useTable("documents")
  const { rows: semesters } = useTable("semesters")

  const now = new Date()
  const name = localStorage.getItem("studyos:name")
  const semester = semesters.find((s) => s.is_current)
  const active = modules.rows.filter((m) => m.status === "aktiv")

  const d = useMemo(() => {
    const live = tasks.filter((t) => !t.archived)
    const open = live.filter((t) => t.status !== "erledigt")
    const overdue = open.filter((t) => t.due_date && daysUntil(t.due_date) < 0)
    const upcomingSubs = open.filter((t) => t.is_submission && t.due_date && daysUntil(t.due_date) >= 0 && daysUntil(t.due_date) <= 14)
    const futureExams = exams.filter((e) => daysUntil(e.date) >= 0).sort((a, b) => a.date.localeCompare(b.date))
    const weekStart = startOfWeek(new Date())
    const weekMinutes = sessions.filter((s) => new Date(s.started_at) >= weekStart).reduce((a, s) => a + s.duration_minutes, 0)
    const doneWeek = live.filter((t) => t.completed_at && new Date(t.completed_at) >= weekStart).length
    const nextSession = occurrences(events.filter((e) => e.type === "lernsession"), new Date(), addDays(startOfDay(new Date()), 8))[0]

    const deadlines: Deadline[] = [
      ...open.filter((t) => t.due_date && daysUntil(t.due_date) >= 0 && daysUntil(t.due_date) <= 14).map((t) => ({
        id: t.id, title: t.title, module: modules.rows.find((m) => m.id === t.module_id), date: t.due_date!, kind: t.is_submission ? "Abgabe" as const : "Aufgabe" as const,
        priority: t.priority, progress: subtaskProgress(t, subtasks), onOpen: () => openDialog({ kind: "task", initial: t }),
      })),
      ...futureExams.filter((e) => daysUntil(e.date) <= 21).map((e) => ({
        id: e.id, title: e.title, module: modules.rows.find((m) => m.id === e.module_id), date: e.date.slice(0, 10), kind: "Prüfung" as const,
        progress: e.progress, onOpen: () => router.push("/pruefungen"),
      })),
    ].sort((a, b) => a.date.localeCompare(b.date)).slice(0, 7)

    return {
      open, overdue, upcomingSubs, futureExams, weekMinutes, doneWeek, nextSession, deadlines,
      ranked: rankTasks(live, modules.rows, exams),
      suggestions: studySuggestions(exams, modules.rows),
      recentNotes: [...notes].sort((a, b) => b.updated_at.localeCompare(a.updated_at)).slice(0, 4),
      recentDocs: [...docs].sort((a, b) => b.created_at.localeCompare(a.created_at)).slice(0, 4),
    }
  }, [tasks, subtasks, exams, events, sessions, notes, docs, modules.rows, router])

  if (modules.loading) {
    return (
      <Page>
        <Skeleton className="mb-6 h-14 w-80" />
        <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">{Array.from({ length: 6 }, (_, i) => <Skeleton key={i} className="h-24" />)}</div>
        <Skeleton className="mt-4 h-72" />
      </Page>
    )
  }

  const nextExam = d.futureExams[0]
  const dueToday = d.open.filter((t) => t.due_date && daysUntil(t.due_date) === 0).length
  const status = [
    dueToday ? `${dueToday} ${dueToday === 1 ? "Aufgabe ist" : "Aufgaben sind"} heute fällig` : "Heute ist nichts fällig",
    d.overdue.length ? `${d.overdue.length} überfällig` : null,
    nextExam ? `nächste Prüfung in ${daysUntil(nextExam.date)} Tagen` : null,
  ].filter(Boolean).join(" · ")

  return (
    <Page>
      <header className="mb-7 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium tracking-wide text-muted-foreground uppercase">
            {now.toLocaleDateString("de-DE", { weekday: "long", day: "numeric", month: "long", year: "numeric" })}
            {semester && ` · ${semester.name}`}
          </p>
          <h1 className="mt-1.5 text-[28px] font-semibold tracking-tight">
            {greeting(now.getHours())}{name ? `, ${name}` : ""} <span className="inline-block origin-bottom-right animate-[wave_1.6s_ease-in-out_1]">👋</span>
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">{status}.</p>
        </div>
      </header>

      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
        <StatCard label="Aktive Module" value={active.length} hint={`${active.reduce((a, m) => a + m.ects, 0)} ECTS`} icon={GraduationCap} href="/module" />
        <StatCard label="Offene Aufgaben" value={d.open.length} hint={d.overdue.length ? `${d.overdue.length} überfällig` : "nichts überfällig"} icon={ListTodo} tone={d.overdue.length ? "danger" : undefined} href="/aufgaben" delay={0.03} />
        <StatCard label="Anstehende Abgaben" value={d.upcomingSubs.length} hint="nächste 14 Tage" icon={CalendarClock} tone={d.upcomingSubs.length ? "warning" : undefined} href="/aufgaben?view=abgaben" delay={0.06} />
        <StatCard label="Kommende Klausuren" value={d.futureExams.length} hint={nextExam ? `nächste in ${daysUntil(nextExam.date)} Tagen` : "keine geplant"} icon={BookMarked} href="/pruefungen" delay={0.09} />
        <StatCard label="Erledigt" value={d.doneWeek} hint="diese Woche" icon={CheckCircle2} href="/aufgaben?view=erledigt" delay={0.12} />
        <StatCard label="Lernzeit" value={fmtMinutes(d.weekMinutes)} hint="diese Woche" icon={Timer} href="/statistiken" delay={0.15} />
      </div>

      <div className="mt-4 grid grid-cols-1 gap-4 xl:grid-cols-[minmax(0,1fr)_380px]">
        <div className="space-y-4">
          <TodaysFocus ranked={d.ranked} suggestions={d.suggestions} overdue={d.overdue} nextSession={d.nextSession} modules={modules.rows} />
          <UpcomingDeadlines items={d.deadlines} />
          <ModuleCards modules={active} tasks={tasks} exams={exams} lectures={lectures} />
        </div>
        <div className="space-y-4">
          <NextExamCard exam={nextExam} module={modules.rows.find((m) => m.id === nextExam?.module_id)} />
          <StudyTimeChart sessions={sessions} />
          <StreakCard sessions={sessions} tasks={tasks} />
          <QuickActions />
          <RecentList notes={d.recentNotes} docs={d.recentDocs} modules={modules.rows} />
        </div>
      </div>
    </Page>
  )
}
