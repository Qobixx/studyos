"use client"

import { useMemo, useSyncExternalStore } from "react"
import { daysUntil, fmtTime, isoDate, relativeDay } from "./dates"
import { occurrences } from "./events"
import { cardStats } from "./srs"
import { useTable } from "./db/store"

export interface AppNotification {
  key: string
  title: string
  detail: string
  href: string
  tone: "danger" | "warning" | "info"
}

// shortcut: notifications are derived from tasks/exams and read state lives in localStorage;
// the `notifications` table in the schema is for push/e-mail later (Phase 5).
const READ_KEY = "studyos:read-notifications"
const listeners = new Set<() => void>()
const readIds = () => localStorage.getItem(READ_KEY) ?? "[]"

export function markRead(keys: string[]) {
  const set = new Set<string>([...(JSON.parse(readIds()) as string[]), ...keys])
  localStorage.setItem(READ_KEY, JSON.stringify([...set].slice(-500)))
  listeners.forEach((l) => l())
}

export function useNotifications() {
  const { rows: tasks } = useTable("tasks")
  const { rows: exams } = useTable("exams")
  const { rows: modules } = useTable("modules")
  const { rows: cards } = useTable("flashcards")
  const { rows: goals } = useTable("learning_goals")
  const { rows: events } = useTable("events")
  const { rows: projects } = useTable("projects")
  const raw = useSyncExternalStore((l) => (listeners.add(l), () => listeners.delete(l)), readIds, () => "[]")

  return useMemo(() => {
    const read = new Set(JSON.parse(raw) as string[])
    const name = (id: string | null) => modules.find((m) => m.id === id)?.name ?? "Ohne Modul"
    const list: AppNotification[] = []
    for (const t of tasks) {
      if (t.status === "erledigt" || t.archived || !t.due_date) continue
      const d = daysUntil(t.due_date)
      if (d < 0) list.push({ key: `overdue:${t.id}:${t.due_date}`, title: `Überfällig: ${t.title}`, detail: `${name(t.module_id)} · ${relativeDay(t.due_date)}`, href: "/aufgaben", tone: "danger" })
      else if (d <= 2) list.push({ key: `due:${t.id}:${t.due_date}`, title: `${t.is_submission ? "Abgabe" : "Aufgabe"} ${relativeDay(t.due_date)}: ${t.title}`, detail: name(t.module_id), href: "/aufgaben", tone: "warning" })
    }
    for (const e of exams) {
      const d = daysUntil(e.date)
      if (d >= 0 && d <= 7) list.push({ key: `exam:${e.id}:${e.date}`, title: `${e.title} ${relativeDay(e.date)}`, detail: `Vorbereitung ${e.progress} %`, href: "/pruefungen", tone: "info" })
    }
    const now = new Date()
    for (const o of occurrences(events.filter((e) => e.type === "lernsession"), now, new Date(now.getTime() + 24 * 3_600_000))) {
      list.push({ key: `session:${o.event.id}:${o.start.toISOString()}`, title: `Lernsession ${relativeDay(isoDate(o.start))} um ${fmtTime(o.start.toISOString())}: ${o.event.title}`, detail: name(o.event.module_id), href: "/kalender", tone: "info" })
    }
    for (const p of projects) {
      if (p.status === "abgeschlossen" || !p.deadline) continue
      const d = daysUntil(p.deadline)
      if (d >= 0 && d <= 3) list.push({ key: `project:${p.id}:${p.deadline}`, title: `Projekt-Deadline ${relativeDay(p.deadline)}: ${p.name}`, detail: name(p.module_id), href: `/projekte/${p.id}`, tone: "warning" })
    }
    const due = cardStats(cards).due
    if (due) list.push({ key: `cards:${isoDate()}`, title: `${due} Karteikarten heute fällig`, detail: "Spaced Repetition", href: "/karteikarten?tab=lernen", tone: "info" })
    for (const g of goals) {
      if (g.achieved_at && daysUntil(g.achieved_at.slice(0, 10)) >= -3) list.push({ key: `goal:${g.id}`, title: `Lernziel erreicht: ${g.title}`, detail: name(g.module_id), href: "/ziele", tone: "info" })
    }
    const items = list.map((n) => ({ ...n, read: read.has(n.key) }))
    return { items, unread: items.filter((n) => !n.read).length }
  }, [tasks, exams, modules, cards, goals, events, projects, raw])
}
