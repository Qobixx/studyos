"use client"

import { useState } from "react"
import { BarChart3, BookOpenCheck, CheckCircle2, Flame, GraduationCap, Layers, Target, Timer } from "lucide-react"
import { Bar, BarChart, CartesianGrid, Cell, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts"
import { Badge, Card, Page, PageHeader, Progress, Segmented } from "@/components/common"
import { StatCard, streak } from "@/components/dashboard/widgets"
import { addDays, fmtMinutes, isoDate, startOfDay, startOfWeek } from "@/lib/dates"
import { useTable } from "@/lib/db/store"
import { cardStats } from "@/lib/srs"

const ACCENT = "#7c7cff"
const AXIS = { tickLine: false, axisLine: false, tick: { fill: "#8a90a2", fontSize: 11 } } as const
const TIP = { background: "var(--popover)", border: "1px solid var(--border)", borderRadius: 10, fontSize: 12 }

type Range = "woche" | "monat"

/** 12 weeks × 7 days of study minutes, one hue from light to dark. */
function Heatmap({ perDay }: { perDay: Map<string, number> }) {
  const end = startOfDay(new Date())
  const first = addDays(startOfWeek(end), -11 * 7)
  const weeks = Array.from({ length: 12 }, (_, w) => Array.from({ length: 7 }, (_, d) => addDays(first, w * 7 + d)))
  const level = (m: number) => (m === 0 ? 0 : m < 30 ? 0.3 : m < 60 ? 0.5 : m < 120 ? 0.75 : 1)
  return (
    <div>
      <div className="flex gap-1 overflow-x-auto">
        {weeks.map((week, i) => (
          <div key={i} className="flex flex-col gap-1">
            {week.map((d) => {
              const key = isoDate(d)
              const m = perDay.get(key) ?? 0
              const future = d > end
              return (
                <div key={key} title={`${d.toLocaleDateString("de-DE", { weekday: "short", day: "2-digit", month: "short" })}: ${fmtMinutes(m)}`}
                  className="size-3.5 rounded-[3px] bg-muted"
                  style={future ? { opacity: 0.3 } : m ? { background: ACCENT, opacity: level(m) } : undefined} />
              )
            })}
          </div>
        ))}
      </div>
      <div className="mt-2 flex items-center gap-1 text-[11px] text-muted-foreground">
        weniger {[0, 0.3, 0.5, 0.75, 1].map((o) => <span key={o} className="size-2.5 rounded-[2px] bg-muted" style={o ? { background: ACCENT, opacity: o } : undefined} />)} mehr
      </div>
    </div>
  )
}

export default function StatsPage() {
  const { rows: sessions } = useTable("study_sessions")
  const { rows: modules } = useTable("modules")
  const { rows: tasks } = useTable("tasks")
  const { rows: cards } = useTable("flashcards")
  const { rows: reviews } = useTable("flashcard_reviews")
  const { rows: goals } = useTable("learning_goals")
  const { rows: semesters } = useTable("semesters")
  const [range, setRange] = useState<Range>("woche")

  const today = startOfDay(new Date())
  const from = range === "woche" ? startOfWeek(today) : new Date(today.getFullYear(), today.getMonth(), 1)
  const inRange = (iso: string | null) => !!iso && new Date(iso) >= from
  const perDay = new Map<string, number>()
  for (const s of sessions) {
    const k = isoDate(new Date(s.started_at))
    perDay.set(k, (perDay.get(k) ?? 0) + s.duration_minutes)
  }

  const rangeMinutes = sessions.filter((s) => inRange(s.started_at)).reduce((a, s) => a + s.duration_minutes, 0)
  const rangeTasks = tasks.filter((t) => inRange(t.completed_at)).length
  const rangeReviews = reviews.filter((r) => inRange(r.reviewed_at)).length
  const demo = [sessions, tasks, cards, goals].some((list) => list.some((r) => r.is_demo))

  // 8 weeks or 6 months of study time
  const series = range === "woche"
    ? Array.from({ length: 8 }, (_, i) => {
      const s = addDays(startOfWeek(today), (i - 7) * 7)
      const e = addDays(s, 7)
      return { label: `KW ${s.toLocaleDateString("de-DE", { day: "2-digit", month: "2-digit" })}`, min: sessions.filter((x) => new Date(x.started_at) >= s && new Date(x.started_at) < e).reduce((a, x) => a + x.duration_minutes, 0) }
    })
    : Array.from({ length: 6 }, (_, i) => {
      const s = new Date(today.getFullYear(), today.getMonth() - 5 + i, 1)
      const e = new Date(s.getFullYear(), s.getMonth() + 1, 1)
      return { label: s.toLocaleDateString("de-DE", { month: "short" }), min: sessions.filter((x) => new Date(x.started_at) >= s && new Date(x.started_at) < e).reduce((a, x) => a + x.duration_minutes, 0) }
    })

  const perModule = modules
    .map((m) => ({ name: m.name, color: m.color, min: sessions.filter((s) => s.module_id === m.id && inRange(s.started_at)).reduce((a, s) => a + s.duration_minutes, 0) }))
    .filter((m) => m.min > 0)
    .sort((a, b) => b.min - a.min)

  const current = semesters.find((s) => s.is_current)
  const ectsDone = modules.filter((m) => m.status === "abgeschlossen").reduce((a, m) => a + m.ects, 0)
  const ectsCurrent = modules.filter((m) => current && m.semester_id === current.id).reduce((a, m) => a + m.ects, 0)
  const ectsTotal = modules.reduce((a, m) => a + m.ects, 0)
  const cs = cardStats(cards)
  const goalsDone = goals.filter((g) => g.achieved_at).length

  return (
    <Page className="max-w-6xl">
      <PageHeader
        title="Lernstatistiken"
        description="Berechnet aus deinen gespeicherten Lernsessions, Aufgaben und Karteikarten"
        actions={
          <>
            {demo && <Badge className="bg-warning/15 text-warning">enthält Demodaten</Badge>}
            <Segmented<Range> value={range} onChange={setRange} options={[{ value: "woche", label: "Diese Woche" }, { value: "monat", label: "Dieser Monat" }]} />
          </>
        }
      />

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard label="Lernzeit" value={fmtMinutes(rangeMinutes)} icon={Timer} href="/pomodoro" />
        <StatCard label="Aufgaben erledigt" value={String(rangeTasks)} icon={CheckCircle2} href="/aufgaben" delay={0.05} />
        <StatCard label="Karten wiederholt" value={String(rangeReviews)} hint={`${cs.learned} gelernt`} icon={Layers} href="/karteikarten" delay={0.1} />
        <StatCard label="Lernstreak" value={`${streak(sessions)} Tage`} icon={Flame} href="/planer" delay={0.15} />
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-[1.4fr_1fr]">
        <Card title={range === "woche" ? "Lernzeit pro Woche" : "Lernzeit pro Monat"} icon={BarChart3}>
          <div className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={series.map((x) => ({ ...x, h: x.min / 60 }))} margin={{ left: -18, right: 4, top: 6 }}>
                <CartesianGrid vertical={false} stroke="rgb(128 128 128 / 0.15)" />
                <XAxis dataKey="label" {...AXIS} />
                <YAxis {...AXIS} allowDecimals={false} tickFormatter={(v) => `${v} h`} />
                <Tooltip cursor={{ fill: "rgb(128 128 128 / 0.1)" }} contentStyle={TIP} formatter={(v) => [fmtMinutes(Math.round(Number(v) * 60)), "Lernzeit"]} />
                <Bar dataKey="h" fill={ACCENT} radius={[4, 4, 0, 0]} maxBarSize={36} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card title="Lernstreak · 12 Wochen" icon={Flame}>
          <Heatmap perDay={perDay} />
        </Card>

        <Card title={`Lernzeit pro Modul · ${range === "woche" ? "diese Woche" : "dieser Monat"}`} icon={GraduationCap}>
          {perModule.length ? (
            <div style={{ height: Math.max(120, perModule.length * 36) }}>
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={perModule} layout="vertical" margin={{ left: 0, right: 12 }}>
                  <XAxis type="number" hide />
                  <YAxis type="category" dataKey="name" {...AXIS} width={130} />
                  <Tooltip cursor={{ fill: "rgb(128 128 128 / 0.1)" }} contentStyle={TIP} formatter={(v) => [fmtMinutes(Number(v)), "Lernzeit"]} />
                  <Bar dataKey="min" radius={[0, 4, 4, 0]} maxBarSize={20}>
                    {perModule.map((m) => <Cell key={m.name} fill={m.color} />)}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          ) : <p className="text-sm text-muted-foreground">Keine Lernzeit in diesem Zeitraum.</p>}
        </Card>

        <div className="space-y-4">
          <Card title="ECTS-Fortschritt" icon={BookOpenCheck}>
            <div className="space-y-3 text-sm">
              <div>
                <div className="flex justify-between"><span>Abgeschlossen</span><span className="tabular-nums">{ectsDone} / {ectsTotal} ECTS</span></div>
                <Progress className="mt-1.5" value={ectsTotal ? (ectsDone / ectsTotal) * 100 : 0} />
              </div>
              {current && <p className="text-xs text-muted-foreground">{current.name}: {ectsCurrent} ECTS belegt</p>}
            </div>
          </Card>
          <Card title="Lernziele" icon={Target}>
            <p className="text-sm"><span className="text-lg font-semibold tabular-nums">{goalsDone}</span> von {goals.length} erreicht</p>
            <Progress className="mt-2" value={goals.length ? (goalsDone / goals.length) * 100 : 0} />
          </Card>
        </div>
      </div>
    </Page>
  )
}
