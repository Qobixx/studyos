"use client"

import { useEffect, useMemo, useState } from "react"
import { useSearchParams } from "next/navigation"
import { CalendarDays, CheckSquare, ChevronLeft, ChevronRight, Columns3, Flag, GraduationCap, List, Plus, Search } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Card, EmptyState, ModuleIcon, NativeSelect, Page, PageHeader, Segmented, Skeleton } from "@/components/common"
import { MonthGrid } from "@/components/calendar/month-grid"
import { Kanban } from "@/components/tasks/kanban"
import { TaskList, sortTasks } from "@/components/tasks/task-list"
import { daysUntil, parseDate } from "@/lib/dates"
import { useTable } from "@/lib/db/store"
import { PRIORITY } from "@/lib/meta"
import { openDialog } from "@/lib/ui"
import type { Priority } from "@/lib/types"

type View = "liste" | "kanban" | "kalender" | "modul" | "prioritaet"
type Scope = "offen" | "abgaben" | "ueberfaellig" | "erledigt" | "archiv" | "alle"

export default function TasksPage() {
  const params = useSearchParams()
  const { rows: tasks, loading } = useTable("tasks")
  const { rows: modules } = useTable("modules")
  const [view, setView] = useState<View>("liste")
  const [scope, setScope] = useState<Scope>(params.get("view") === "abgaben" ? "abgaben" : params.get("view") === "erledigt" ? "erledigt" : "offen")
  const [query, setQuery] = useState("")
  const [moduleId, setModuleId] = useState("")
  const [month, setMonth] = useState(() => new Date())

  useEffect(() => {
    const id = params.get("task")
    const t = id && tasks.find((x) => x.id === id)
    if (t) openDialog({ kind: "task", initial: t })
  }, [params, tasks])

  const filtered = useMemo(() => {
    const q = query.toLowerCase()
    return sortTasks(tasks.filter((t) => {
      if (scope === "archiv" ? !t.archived : t.archived) return false
      if (scope === "offen" && t.status === "erledigt") return false
      if (scope === "abgaben" && (!t.is_submission || t.status === "erledigt")) return false
      if (scope === "ueberfaellig" && (t.status === "erledigt" || !t.due_date || daysUntil(t.due_date) >= 0)) return false
      if (scope === "erledigt" && t.status !== "erledigt") return false
      if (moduleId && t.module_id !== moduleId) return false
      return !q || `${t.title} ${t.description} ${t.notes}`.toLowerCase().includes(q)
    }))
  }, [tasks, scope, query, moduleId])

  const kanbanTasks = view === "kanban" ? filtered.concat(scope === "offen" ? sortTasks(tasks.filter((t) => t.status === "erledigt" && !t.archived && (!moduleId || t.module_id === moduleId))) : []) : filtered
  const empty = <EmptyState icon={CheckSquare} title="Keine Aufgaben" text="Hier ist alles erledigt – oder der Filter ist zu streng." action={<Button size="sm" onClick={() => openDialog({ kind: "task", initial: { module_id: moduleId || null } })}><Plus /> Aufgabe anlegen</Button>} />
  const overdueCount = tasks.filter((t) => !t.archived && t.status !== "erledigt" && t.due_date && daysUntil(t.due_date) < 0).length

  return (
    <Page>
      <PageHeader
        title="Aufgaben & Abgaben"
        description={`${tasks.filter((t) => !t.archived && t.status !== "erledigt").length} offen${overdueCount ? ` · ${overdueCount} überfällig` : ""}`}
        actions={<Button onClick={() => openDialog({ kind: "task", initial: { module_id: moduleId || null } })}><Plus /> Neue Aufgabe</Button>}
      />

      <div className="mb-4 flex flex-wrap items-center gap-2">
        <Segmented<View> value={view} onChange={setView} options={[
          { value: "liste", label: "Liste", icon: List }, { value: "kanban", label: "Kanban", icon: Columns3 }, { value: "kalender", label: "Kalender", icon: CalendarDays },
          { value: "modul", label: "Nach Modul", icon: GraduationCap }, { value: "prioritaet", label: "Nach Priorität", icon: Flag },
        ]} />
        <div className="ml-auto flex flex-wrap items-center gap-2">
          <div className="relative">
            <Search className="pointer-events-none absolute top-2 left-2.5 size-4 text-muted-foreground" />
            <Input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Filtern…" className="w-44 pl-8" />
          </div>
          <NativeSelect value={moduleId} onChange={(e) => setModuleId(e.target.value)} className="w-44">
            <option value="">Alle Module</option>
            {modules.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}
          </NativeSelect>
          <NativeSelect value={scope} onChange={(e) => setScope(e.target.value as Scope)} className="w-36">
            <option value="offen">Offen</option><option value="abgaben">Abgaben</option><option value="ueberfaellig">Überfällig</option>
            <option value="erledigt">Erledigt</option><option value="archiv">Archiv</option><option value="alle">Alle</option>
          </NativeSelect>
        </div>
      </div>

      {loading ? <Skeleton className="h-96" /> : view === "kanban" ? (
        <Kanban tasks={kanbanTasks} modules={modules} />
      ) : view === "kalender" ? (
        <div>
          <div className="mb-3 flex items-center gap-2">
            <Button variant="ghost" size="icon-sm" aria-label="Vorheriger Monat" onClick={() => setMonth(new Date(month.getFullYear(), month.getMonth() - 1, 1))}><ChevronLeft /></Button>
            <Button variant="ghost" size="icon-sm" aria-label="Nächster Monat" onClick={() => setMonth(new Date(month.getFullYear(), month.getMonth() + 1, 1))}><ChevronRight /></Button>
            <span className="text-sm font-medium">{month.toLocaleDateString("de-DE", { month: "long", year: "numeric" })}</span>
          </div>
          <MonthGrid month={month} items={filtered.filter((t) => t.due_date).map((t) => ({
            id: t.id, date: parseDate(t.due_date!), label: t.title, color: modules.find((m) => m.id === t.module_id)?.color ?? "#8a90a2", onClick: () => openDialog({ kind: "task", initial: t }),
          }))} />
        </div>
      ) : view === "modul" ? (
        <div className="space-y-4">
          {[...modules, null].map((m) => {
            const list = filtered.filter((t) => t.module_id === (m?.id ?? null))
            if (!list.length) return null
            return (
              <Card key={m?.id ?? "none"} title={`${m?.name ?? "Ohne Modul"} · ${list.length}`} action={m && <ModuleIcon module={m} size="sm" />}>
                <TaskList tasks={list} modules={modules} />
              </Card>
            )
          })}
          {!filtered.length && empty}
        </div>
      ) : view === "prioritaet" ? (
        <div className="space-y-4">
          {(Object.keys(PRIORITY).reverse() as Priority[]).map((p) => {
            const list = filtered.filter((t) => t.priority === p)
            return list.length ? <Card key={p} title={`${PRIORITY[p].label} · ${list.length}`}><TaskList tasks={list} modules={modules} /></Card> : null
          })}
          {!filtered.length && empty}
        </div>
      ) : (
        <div className="surface p-1.5"><TaskList tasks={filtered} modules={modules} empty={<div className="p-4">{empty}</div>} /></div>
      )}
    </Page>
  )
}
