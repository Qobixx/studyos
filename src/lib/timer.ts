"use client"

import { useSyncExternalStore } from "react"
import { toast } from "sonner"
import { insertRow } from "./db/store"

// Global Pomodoro timer. Lives outside React so it keeps running across pages; persisted in
// localStorage so a reload does not lose a running session.

export type Phase = "arbeit" | "pause" | "lange_pause"

export interface TimerSettings {
  work: number
  short: number
  long: number
  /** Long break after this many work sessions. */
  every: number
}

export interface TimerState {
  phase: Phase
  status: "idle" | "running" | "paused"
  /** Epoch ms when the running phase ends. */
  endsAt: number | null
  /** Remaining ms while paused / idle. */
  remaining: number
  /** Completed work sessions in the current cycle. */
  cycle: number
  /** When the current work block was first started (ISO). */
  startedAt: string | null
  moduleId: string | null
  taskId: string | null
  goal: string
  notes: string
}

export const DEFAULT_SETTINGS: TimerSettings = { work: 25, short: 5, long: 15, every: 4 }
const KEY = "studyos:timer"
const SETTINGS_KEY = "studyos:pomodoro"

export const PHASE_LABEL: Record<Phase, string> = { arbeit: "Fokus", pause: "Kurze Pause", lange_pause: "Lange Pause" }

function readSettings(): TimerSettings {
  try {
    return { ...DEFAULT_SETTINGS, ...JSON.parse(localStorage.getItem(SETTINGS_KEY) ?? "{}") }
  } catch {
    return DEFAULT_SETTINGS
  }
}

const minutesOf = (phase: Phase, s: TimerSettings) => (phase === "arbeit" ? s.work : phase === "pause" ? s.short : s.long)

function initial(): TimerState {
  return { phase: "arbeit", status: "idle", endsAt: null, remaining: readSettings().work * 60_000, cycle: 0, startedAt: null, moduleId: null, taskId: null, goal: "", notes: "" }
}

let state: TimerState | null = null
let settings: TimerSettings | null = null
const listeners = new Set<() => void>()

function load(): TimerState {
  if (state) return state
  try {
    state = { ...initial(), ...JSON.parse(localStorage.getItem(KEY) ?? "{}") }
  } catch {
    state = initial()
  }
  return state!
}

function set(patch: Partial<TimerState>) {
  state = { ...load(), ...patch }
  localStorage.setItem(KEY, JSON.stringify(state))
  listeners.forEach((l) => l())
}

export function getSettings(): TimerSettings {
  return (settings ??= readSettings())
}

export function saveSettings(s: TimerSettings) {
  settings = s
  localStorage.setItem(SETTINGS_KEY, JSON.stringify(s))
  const st = load()
  if (st.status === "idle") set({ remaining: minutesOf(st.phase, s) * 60_000 })
  else listeners.forEach((l) => l())
}

const subscribe = (l: () => void) => (listeners.add(l), () => listeners.delete(l))
const SERVER: TimerState = { phase: "arbeit", status: "idle", endsAt: null, remaining: DEFAULT_SETTINGS.work * 60_000, cycle: 0, startedAt: null, moduleId: null, taskId: null, goal: "", notes: "" }

export function useTimer(): TimerState {
  return useSyncExternalStore(subscribe, load, () => SERVER)
}

export function useTimerSettings(): TimerSettings {
  return useSyncExternalStore(subscribe, getSettings, () => DEFAULT_SETTINGS)
}

/** Remaining ms at `now`. */
export const remainingAt = (s: TimerState, now: number) => (s.status === "running" && s.endsAt ? Math.max(0, s.endsAt - now) : s.remaining)

export function setContext(patch: Partial<Pick<TimerState, "moduleId" | "taskId" | "goal" | "notes">>) {
  set(patch)
}

export function start() {
  const s = load()
  const now = Date.now()
  set({ status: "running", endsAt: now + s.remaining, startedAt: s.phase === "arbeit" ? (s.startedAt ?? new Date(now).toISOString()) : null })
}

export function pause() {
  const s = load()
  if (s.status !== "running") return
  set({ status: "paused", remaining: remainingAt(s, Date.now()), endsAt: null })
}

/** Abbrechen: discards the current block (nothing is saved) and resets the phase. */
export function cancel() {
  const s = load()
  set({ status: "idle", endsAt: null, remaining: minutesOf(s.phase, getSettings()) * 60_000, startedAt: null })
}

async function saveSession(s: TimerState, minutes: number) {
  if (minutes < 1) {
    toast("Session unter einer Minute – nicht gespeichert")
    return
  }
  await insertRow("study_sessions", {
    module_id: s.moduleId, task_id: s.taskId, started_at: s.startedAt ?? new Date(Date.now() - minutes * 60_000).toISOString(),
    duration_minutes: minutes, kind: "pomodoro", notes: s.notes.trim(),
  })
  toast.success(`${minutes} Minuten Lernzeit gespeichert`)
}

function nextPhase(s: TimerState): Pick<TimerState, "phase" | "cycle"> {
  if (s.phase !== "arbeit") return { phase: "arbeit", cycle: s.cycle }
  const cycle = s.cycle + 1
  return cycle >= getSettings().every ? { phase: "lange_pause", cycle: 0 } : { phase: "pause", cycle }
}

/**
 * Session abschließen / phase finished: a work block is saved with the time actually worked,
 * then the next phase is prepared (it starts when the user presses start).
 */
export async function complete() {
  const s = load()
  const total = minutesOf(s.phase, getSettings()) * 60_000
  const worked = Math.round((total - remainingAt(s, Date.now())) / 60_000)
  const next = nextPhase(s)
  set({ ...next, status: "idle", endsAt: null, remaining: minutesOf(next.phase, getSettings()) * 60_000, startedAt: null, notes: s.phase === "arbeit" ? "" : s.notes })
  if (s.phase === "arbeit") await saveSession(s, worked).catch(() => undefined)
}

/** Called every second by <TimerHost>: finishes a phase whose time is up. */
export function checkTimer() {
  const s = load()
  if (s.status !== "running" || !s.endsAt || Date.now() < s.endsAt) return
  chime()
  const wasWork = s.phase === "arbeit"
  void complete()
  if (typeof Notification !== "undefined" && Notification.permission === "granted") {
    new Notification(wasWork ? "Fokus-Session beendet" : "Pause vorbei", { body: wasWork ? "Zeit für eine Pause." : "Bereit für die nächste Session?" })
  }
}

function chime() {
  try {
    const ctx = new AudioContext()
    ;[0, 0.18, 0.36].forEach((t, i) => {
      const o = ctx.createOscillator()
      const g = ctx.createGain()
      o.frequency.value = [660, 880, 990][i]
      g.gain.setValueAtTime(0.0001, ctx.currentTime + t)
      g.gain.exponentialRampToValueAtTime(0.15, ctx.currentTime + t + 0.02)
      g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + t + 0.3)
      o.connect(g).connect(ctx.destination)
      o.start(ctx.currentTime + t)
      o.stop(ctx.currentTime + t + 0.32)
    })
  } catch {
    // audio not available – the toast is enough
  }
}

export const fmtClock = (ms: number) => {
  const sec = Math.ceil(ms / 1000)
  return `${String(Math.floor(sec / 60)).padStart(2, "0")}:${String(sec % 60).padStart(2, "0")}`
}
