"use client"

import Link from "next/link"
import { CheckSquare, Maximize2, Minimize2, Target, X } from "lucide-react"
import { useSyncExternalStore } from "react"
import { Button } from "@/components/ui/button"
import { Textarea } from "@/components/ui/textarea"
import { Progress } from "@/components/common"
import { SessionContext } from "@/components/timer/session-context"
import { TimerControls } from "@/components/timer/timer"
import { subtaskProgress } from "@/components/dashboard/widgets"
import { updateRow, useTable } from "@/lib/db/store"
import { fmtMinutes, isoDate } from "@/lib/dates"
import { setContext, useTimer } from "@/lib/timer"

const useFullscreen = () =>
  useSyncExternalStore(
    (l) => (document.addEventListener("fullscreenchange", l), () => document.removeEventListener("fullscreenchange", l)),
    () => !!document.fullscreenElement,
    () => false,
  )

/** Distraction-free focus mode: goal, timer, current task, progress and a notes field. */
export default function StudyModePage() {
  const s = useTimer()
  const full = useFullscreen()
  const { rows: tasks } = useTable("tasks")
  const { rows: subtasks } = useTable("subtasks")
  const { rows: sessions } = useTable("study_sessions")
  const { rows: modules } = useTable("modules")
  const task = tasks.find((t) => t.id === s.taskId)
  const mod = modules.find((m) => m.id === s.moduleId)
  const todayMin = sessions.filter((x) => isoDate(new Date(x.started_at)) === isoDate()).reduce((a, x) => a + x.duration_minutes, 0)
  const subs = task ? subtasks.filter((x) => x.task_id === task.id).sort((a, b) => a.position - b.position) : []
  const pct = task ? subtaskProgress(task, subtasks) : 0

  return (
    <div className="fixed inset-0 z-40 overflow-y-auto bg-background">
      <div className="pointer-events-none absolute inset-0 opacity-70" style={{ background: `radial-gradient(800px 400px at 50% 0%, ${mod?.color ?? "#7072ff"}22, transparent 70%)` }} />
      <div className="relative mx-auto flex min-h-full max-w-5xl flex-col px-6 py-6">
        <div className="flex items-center justify-between">
          <p className="text-sm text-muted-foreground">Study Mode{mod && <> · <span style={{ color: mod.color }}>{mod.name}</span></>}</p>
          <div className="flex gap-1">
            <Button variant="ghost" size="icon" aria-label={full ? "Vollbild beenden" : "Vollbild"} onClick={() => (full ? document.exitFullscreen() : document.documentElement.requestFullscreen())}>
              {full ? <Minimize2 /> : <Maximize2 />}
            </Button>
            <Button variant="ghost" size="icon" aria-label="Study Mode verlassen" asChild><Link href="/pomodoro"><X /></Link></Button>
          </div>
        </div>

        <div className="mt-6 text-center">
          <p className="flex items-center justify-center gap-1.5 text-xs tracking-wide text-muted-foreground uppercase"><Target className="size-3.5" /> Lernziel</p>
          <input value={s.goal} onChange={(e) => setContext({ goal: e.target.value })} placeholder="Woran arbeitest du jetzt?"
            className="mt-1 w-full bg-transparent text-center text-2xl font-semibold tracking-tight outline-none placeholder:text-muted-foreground/50" />
        </div>

        <div className="my-10"><TimerControls size="lg" /></div>

        <div className="grid gap-4 md:grid-cols-2">
          <div className="surface space-y-4 p-5">
            <div>
              <p className="mb-1.5 text-xs text-muted-foreground">Heute gelernt</p>
              <p className="text-xl font-semibold tabular-nums">{fmtMinutes(todayMin)}</p>
            </div>
            {task ? (
              <div>
                <p className="mb-1.5 flex items-center gap-1.5 text-xs text-muted-foreground"><CheckSquare className="size-3.5" /> Aktuelle Aufgabe</p>
                <p className="font-medium">{task.title}</p>
                {subs.length > 0 && (
                  <>
                    <div className="mt-2 flex items-center gap-2"><Progress value={pct} color={mod?.color} /><span className="text-xs tabular-nums">{subs.filter((x) => x.done).length}/{subs.length}</span></div>
                    <ul className="mt-3 space-y-1">
                      {subs.map((x) => (
                        <li key={x.id}>
                          <label className="flex cursor-pointer items-center gap-2 text-sm">
                            <input type="checkbox" checked={x.done} onChange={() => updateRow("subtasks", x.id, { done: !x.done })} className="accent-[var(--primary)]" />
                            <span className={x.done ? "text-muted-foreground line-through" : ""}>{x.title}</span>
                          </label>
                        </li>
                      ))}
                    </ul>
                  </>
                )}
              </div>
            ) : <SessionContext compact />}
          </div>
          <div className="surface flex flex-col p-5">
            <p className="mb-2 text-xs text-muted-foreground">Notizen zur Session (werden mit der Lernzeit gespeichert)</p>
            <Textarea value={s.notes} onChange={(e) => setContext({ notes: e.target.value })} placeholder="Gedanken, offene Fragen, nächste Schritte…" className="min-h-40 flex-1 resize-none" />
          </div>
        </div>
      </div>
    </div>
  )
}
