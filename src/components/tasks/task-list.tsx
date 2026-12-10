"use client"

import { CalendarDays, Clock, Repeat } from "lucide-react"
import { Checkbox } from "@/components/ui/checkbox"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Badge, ModuleTag, PriorityBadge } from "@/components/common"
import { daysUntil, fmtDate, fmtMinutes, relativeDay } from "@/lib/dates"
import { useTable } from "@/lib/db/store"
import { TASK_CATEGORY, TASK_STATUS } from "@/lib/meta"
import { setTaskStatus } from "@/lib/tasks"
import { openDialog } from "@/lib/ui"
import { cn } from "@/lib/utils"
import type { Module, Task, TaskStatus } from "@/lib/types"

export function DueLabel({ task }: { task: Task }) {
  if (!task.due_date) return null
  const d = daysUntil(task.due_date)
  const done = task.status === "erledigt"
  return (
    <span className={cn("inline-flex items-center gap-1 text-xs tabular-nums", !done && d < 0 ? "text-destructive" : !done && d <= 1 ? "text-warning" : "text-muted-foreground")}>
      <CalendarDays className="size-3" />
      {d >= -1 && d <= 7 ? relativeDay(task.due_date) : fmtDate(task.due_date)}
    </span>
  )
}

export function TaskRow({ task, module }: { task: Task; module?: Module }) {
  const { rows: subtasks } = useTable("subtasks")
  const own = subtasks.filter((s) => s.task_id === task.id)
  const done = task.status === "erledigt"
  return (
    <div className="@container">
    <div className="group flex flex-wrap items-center gap-x-3 gap-y-2 rounded-lg px-3 py-2.5 @2xl:flex-nowrap transition-colors hover:bg-muted/40">
      <Checkbox
        checked={done}
        onCheckedChange={(v) => setTaskStatus(task, v === true ? "erledigt" : "offen")}
        aria-label={`${task.title} als erledigt markieren`}
        className="rounded-full"
      />
      <button onClick={() => openDialog({ kind: "task", initial: task })} className="flex min-w-0 flex-1 flex-col items-start gap-1 text-left @2xl:flex-row @2xl:items-center @2xl:gap-3">
        <span className={cn("max-w-full min-w-0 truncate text-sm", done && "text-muted-foreground line-through")}>{task.title}</span>
        <span className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1">
          {task.is_submission && <Badge className="bg-primary/10 text-primary">Abgabe</Badge>}
          <span className="hidden text-xs whitespace-nowrap text-muted-foreground @3xl:inline">{TASK_CATEGORY[task.category]}</span>
          {own.length > 0 && <span className="text-xs text-muted-foreground tabular-nums">{own.filter((s) => s.done).length}/{own.length}</span>}
          {task.recurrence === "weekly" && <Repeat className="size-3 text-muted-foreground" aria-label="wöchentlich" />}
        </span>
      </button>
      <div className="ml-7 flex w-full shrink-0 items-center gap-3 @2xl:ml-0 @2xl:w-auto">
        {task.estimated_minutes ? <span className="hidden items-center gap-1 text-xs whitespace-nowrap text-muted-foreground @4xl:inline-flex"><Clock className="size-3" />{fmtMinutes(task.estimated_minutes)}</span> : null}
        <span className="hidden @2xl:inline"><ModuleTag module={module} /></span>
        <Select value={task.status} onValueChange={(v) => void setTaskStatus(task, v as TaskStatus)}>
          <SelectTrigger size="sm" className="w-[8.5rem] text-xs" aria-label={`Status von ${task.title}`}><SelectValue /></SelectTrigger>
          <SelectContent>
            {Object.entries(TASK_STATUS).map(([v, l]) => <SelectItem key={v} value={v}>{l}</SelectItem>)}
          </SelectContent>
        </Select>
        <PriorityBadge priority={task.priority} />
        <span className="ml-auto w-24 text-right whitespace-nowrap @2xl:ml-0"><DueLabel task={task} /></span>
      </div>
    </div>
    </div>
  )
}

export function TaskList({ tasks, modules, empty }: { tasks: Task[]; modules: Module[]; empty?: React.ReactNode }) {
  if (!tasks.length) return <>{empty}</>
  return (
    <div className="divide-y divide-border/50">
      {tasks.map((t) => <TaskRow key={t.id} task={t} module={modules.find((m) => m.id === t.module_id)} />)}
    </div>
  )
}

/** Open first, then by due date (none last), then priority. */
export function sortTasks(tasks: Task[]): Task[] {
  const p = { dringend: 0, hoch: 1, mittel: 2, niedrig: 3 }
  return [...tasks].sort((a, b) =>
    Number(a.status === "erledigt") - Number(b.status === "erledigt") ||
    (a.due_date ?? "9999").localeCompare(b.due_date ?? "9999") ||
    p[a.priority] - p[b.priority])
}
