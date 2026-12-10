"use client"

import Link from "next/link"
import { useEffect, useState } from "react"
import { Check, Pause, Play, RotateCcw, Timer } from "lucide-react"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"
import {
  PHASE_LABEL, cancel, checkTimer, complete, fmtClock, pause, remainingAt, start, useTimer, useTimerSettings,
} from "@/lib/timer"

/** Current time, refreshed every `ms` while `active`. */
export function useNow(ms = 1000, active = true) {
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    if (!active) return
    const t = setInterval(() => setNow(Date.now()), ms)
    return () => clearInterval(t)
  }, [ms, active])
  return now
}

/** Mounted once in the app shell: finishes phases on time on every page. */
export function TimerHost() {
  const { status } = useTimer()
  useEffect(() => {
    if (status !== "running") return
    const t = setInterval(checkTimer, 1000)
    return () => clearInterval(t)
  }, [status])
  return null
}

/** Small running-timer chip for the top bar. */
export function TimerChip() {
  const s = useTimer()
  const now = useNow(1000, s.status === "running")
  if (s.status === "idle") return null
  return (
    <Link href="/study-mode" className={cn("hidden h-7 items-center gap-1.5 rounded-full border px-2.5 text-xs tabular-nums sm:inline-flex", s.phase === "arbeit" ? "border-primary/40 bg-primary/10 text-foreground" : "border-success/40 bg-success/10")}>
      <Timer className="size-3.5" /> {fmtClock(remainingAt(s, now))}
      {s.status === "paused" && <span className="text-muted-foreground">pausiert</span>}
    </Link>
  )
}

/** Timer ring with controls; `size` lg is used in the focus mode. */
export function TimerControls({ size = "md" }: { size?: "md" | "lg" }) {
  const s = useTimer()
  const settings = useTimerSettings()
  const now = useNow(250, s.status === "running")
  const left = remainingAt(s, now)
  const total = (s.phase === "arbeit" ? settings.work : s.phase === "pause" ? settings.short : settings.long) * 60_000
  const frac = Math.min(1, Math.max(0, 1 - left / total))
  const R = 88
  const C = 2 * Math.PI * R
  const big = size === "lg"

  return (
    <div className="flex flex-col items-center gap-5">
      <div className={cn("relative", big ? "size-72 sm:size-80" : "size-56")}>
        <svg viewBox="0 0 200 200" className="size-full -rotate-90">
          <circle cx="100" cy="100" r={R} fill="none" stroke="currentColor" strokeWidth="6" className="text-muted" />
          <circle cx="100" cy="100" r={R} fill="none" stroke="currentColor" strokeWidth="6" strokeLinecap="round"
            strokeDasharray={C} strokeDashoffset={C * (1 - frac)} className={cn("transition-[stroke-dashoffset] duration-300", s.phase === "arbeit" ? "text-primary" : "text-success")} />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className={cn("font-semibold tracking-tight tabular-nums", big ? "text-6xl" : "text-5xl")} role="timer" aria-live="off">{fmtClock(left)}</span>
          <span className="mt-1 text-sm text-muted-foreground">{PHASE_LABEL[s.phase]}{s.status === "paused" ? " · pausiert" : ""}</span>
          <span className="mt-3 flex gap-1.5" aria-label={`${s.cycle} von ${settings.every} Sessions im Zyklus`}>
            {Array.from({ length: settings.every }, (_, i) => <span key={i} className={cn("size-1.5 rounded-full", i < s.cycle ? "bg-primary" : "bg-muted")} />)}
          </span>
        </div>
      </div>
      <div className="flex flex-wrap items-center justify-center gap-2">
        {s.status === "running" ? (
          <Button size="lg" variant="secondary" onClick={pause}><Pause /> Pause</Button>
        ) : (
          <Button size="lg" onClick={start}><Play /> {s.status === "paused" ? "Fortsetzen" : s.phase === "arbeit" ? "Start" : "Pause starten"}</Button>
        )}
        {s.status !== "idle" && (
          <>
            <Button size="lg" variant="outline" onClick={() => void complete()}><Check /> {s.phase === "arbeit" ? "Session abschließen" : "Pause beenden"}</Button>
            <Button size="lg" variant="ghost" onClick={cancel}><RotateCcw /> Abbrechen</Button>
          </>
        )}
        {s.status === "idle" && s.phase !== "arbeit" && <Button size="lg" variant="ghost" onClick={() => void complete()}>Pause überspringen</Button>}
      </div>
    </div>
  )
}
