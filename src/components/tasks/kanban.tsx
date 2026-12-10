"use client"

import { DndContext, PointerSensor, KeyboardSensor, useDraggable, useDroppable, useSensor, useSensors, type DragEndEvent } from "@dnd-kit/core"
import { Plus } from "lucide-react"
import { Badge, ModuleTag, PriorityBadge } from "@/components/common"
import { TASK_STATUS } from "@/lib/meta"
import { setTaskStatus } from "@/lib/tasks"
import { openDialog } from "@/lib/ui"
import { cn } from "@/lib/utils"
import type { Module, Task, TaskStatus } from "@/lib/types"
import { DueLabel } from "./task-list"

const COLUMNS: { status: TaskStatus; dot: string }[] = [
  { status: "offen", dot: "bg-muted-foreground" },
  { status: "in_bearbeitung", dot: "bg-sky-400" },
  { status: "wartet", dot: "bg-warning" },
  { status: "erledigt", dot: "bg-success" },
]

function Card({ task, module }: { task: Task; module?: Module }) {
  const { attributes, listeners, setNodeRef, transform, isDragging } = useDraggable({ id: task.id })
  return (
    <div
      ref={setNodeRef}
      {...attributes}
      {...listeners}
      style={transform ? { transform: `translate3d(${transform.x}px, ${transform.y}px, 0)` } : undefined}
      onClick={() => openDialog({ kind: "task", initial: task })}
      className={cn(
        "cursor-grab touch-none rounded-lg border bg-card p-3 shadow-sm transition-shadow hover:border-foreground/15 active:cursor-grabbing",
        isDragging && "z-50 rotate-1 shadow-xl ring-1 ring-primary/40",
      )}
    >
      <p className={cn("text-sm", task.status === "erledigt" && "text-muted-foreground line-through")}>{task.title}</p>
      <div className="mt-2 flex flex-wrap items-center gap-2">
        <PriorityBadge priority={task.priority} />
        {task.is_submission && <Badge className="bg-primary/10 text-primary">Abgabe</Badge>}
        <DueLabel task={task} />
      </div>
      {module && <div className="mt-2"><ModuleTag module={module} /></div>}
    </div>
  )
}

function Column({ status, dot, tasks, modules }: { status: TaskStatus; dot: string; tasks: Task[]; modules: Module[] }) {
  const { setNodeRef, isOver } = useDroppable({ id: status })
  return (
    <div ref={setNodeRef} className={cn("flex min-h-[420px] min-w-[260px] flex-1 flex-col rounded-xl border bg-muted/20 p-2 transition-colors", isOver && "border-primary/40 bg-primary/5")}>
      <div className="flex items-center gap-2 px-2 py-1.5">
        <span className={cn("size-2 rounded-full", dot)} />
        <span className="text-xs font-medium">{TASK_STATUS[status]}</span>
        <span className="text-xs text-muted-foreground tabular-nums">{tasks.length}</span>
        <button className="ml-auto rounded p-0.5 text-muted-foreground hover:bg-muted hover:text-foreground" aria-label={`Aufgabe in ${TASK_STATUS[status]} anlegen`} onClick={() => openDialog({ kind: "task", initial: { status } })}>
          <Plus className="size-3.5" />
        </button>
      </div>
      <div className="mt-1 flex flex-col gap-2">
        {tasks.map((t) => <Card key={t.id} task={t} module={modules.find((m) => m.id === t.module_id)} />)}
      </div>
    </div>
  )
}

export function Kanban({ tasks, modules }: { tasks: Task[]; modules: Module[] }) {
  // distance: a click opens the task, a drag moves it
  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 6 } }), useSensor(KeyboardSensor))
  const onDragEnd = ({ active, over }: DragEndEvent) => {
    const task = tasks.find((t) => t.id === active.id)
    if (task && over) void setTaskStatus(task, over.id as TaskStatus)
  }
  return (
    <DndContext sensors={sensors} onDragEnd={onDragEnd}>
      <div className="flex gap-3 overflow-x-auto pb-2">
        {COLUMNS.map((c) => <Column key={c.status} {...c} tasks={tasks.filter((t) => t.status === c.status)} modules={modules} />)}
      </div>
    </DndContext>
  )
}
