"use client"

import { Plus, X } from "lucide-react"
import { useState } from "react"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { Checkbox } from "@/components/ui/checkbox"
import { DeleteButton, Field, ModuleSelect, NativeSelect, Progress } from "@/components/common"
import { deleteRow, insertRow, updateRow, useTable } from "@/lib/db/store"
import { PRIORITY, TASK_CATEGORY, TASK_STATUS } from "@/lib/meta"
import { setTaskStatus } from "@/lib/tasks"
import { closeDialog } from "@/lib/ui"
import type { NewRow, Priority, Task, TaskCategory, TaskStatus } from "@/lib/types"
import { FormDialog } from "./form-dialog"

function Subtasks({ taskId }: { taskId: string }) {
  const { rows } = useTable("subtasks")
  const items = rows.filter((s) => s.task_id === taskId).sort((a, b) => a.position - b.position)
  const [title, setTitle] = useState("")
  const done = items.filter((s) => s.done).length
  const add = async () => {
    if (!title.trim()) return
    await insertRow("subtasks", { task_id: taskId, title: title.trim(), done: false, position: items.length })
    setTitle("")
  }
  return (
    <Field label={`Teilaufgaben ${items.length ? `(${done}/${items.length})` : ""}`}>
      {items.length > 0 && <Progress value={(done / items.length) * 100} className="mb-1" />}
      <ul className="space-y-1">
        {items.map((s) => (
          <li key={s.id} className="group flex items-center gap-2 rounded-md px-1 py-1 hover:bg-muted/50">
            <Checkbox checked={s.done} onCheckedChange={(v) => updateRow("subtasks", s.id, { done: v === true })} aria-label={s.title} />
            <span className={s.done ? "flex-1 text-sm text-muted-foreground line-through" : "flex-1 text-sm"}>{s.title}</span>
            <button type="button" onClick={() => deleteRow("subtasks", s.id)} className="opacity-0 group-hover:opacity-100" aria-label="Teilaufgabe löschen">
              <X className="size-3.5 text-muted-foreground" />
            </button>
          </li>
        ))}
      </ul>
      <div className="flex gap-2">
        <Input value={title} placeholder="Teilaufgabe hinzufügen…" onChange={(e) => setTitle(e.target.value)}
          onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); void add() } }} />
        <button type="button" onClick={add} className="rounded-lg border px-2 text-muted-foreground hover:text-foreground" aria-label="Hinzufügen"><Plus className="size-4" /></button>
      </div>
    </Field>
  )
}

export function TaskForm({ initial }: { initial?: Partial<Task> }) {
  const { rows: modules } = useTable("modules")
  const { rows: projects } = useTable("projects")
  const [t, setT] = useState<NewRow<"tasks">>({
    module_id: null, project_id: null, title: "", description: "", category: "uebung", priority: "mittel", status: "offen", due_date: null,
    estimated_minutes: null, notes: "", is_submission: false, recurrence: "none", archived: false, completed_at: null, ...initial,
  })
  const set = (p: Partial<NewRow<"tasks">>) => setT((x) => ({ ...x, ...p }))
  const existing = initial?.id ? (initial as Task) : null

  async function save() {
    if (existing) {
      const { status, ...rest } = t
      await updateRow("tasks", existing.id, rest)
      await setTaskStatus({ ...existing, ...rest }, status)
    } else {
      await insertRow("tasks", { ...t, completed_at: t.status === "erledigt" ? new Date().toISOString() : null })
    }
  }

  return (
    <FormDialog
      title={existing ? "Aufgabe bearbeiten" : "Neue Aufgabe"}
      onSubmit={save}
      wide
      footerStart={existing && (
        <>
          <DeleteButton onConfirm={async () => { await deleteRow("tasks", existing.id); closeDialog() }} />
          <button type="button" className="text-xs text-muted-foreground hover:text-foreground" onClick={async () => { await updateRow("tasks", existing.id, { archived: !existing.archived }); closeDialog() }}>
            {existing.archived ? "Wiederherstellen" : "Archivieren"}
          </button>
        </>
      )}
    >
      <Field label="Titel">
        <Input autoFocus required value={t.title} onChange={(e) => set({ title: e.target.value })} placeholder="z. B. Übungsblatt 7 bearbeiten" />
      </Field>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        <Field label="Modul"><ModuleSelect value={t.module_id} onChange={(module_id) => set({ module_id })} modules={modules} /></Field>
        <Field label="Kategorie">
          <NativeSelect value={t.category} onChange={(e) => set({ category: e.target.value as TaskCategory })}>
            {Object.entries(TASK_CATEGORY).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
          </NativeSelect>
        </Field>
        <Field label="Priorität">
          <NativeSelect value={t.priority} onChange={(e) => set({ priority: e.target.value as Priority })}>
            {Object.entries(PRIORITY).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
          </NativeSelect>
        </Field>
        <Field label="Status">
          <NativeSelect value={t.status} onChange={(e) => set({ status: e.target.value as TaskStatus })}>
            {Object.entries(TASK_STATUS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
          </NativeSelect>
        </Field>
        <Field label="Fällig am"><Input type="date" value={t.due_date ?? ""} onChange={(e) => set({ due_date: e.target.value || null })} /></Field>
        <Field label="Aufwand (Minuten)">
          <Input type="number" min={0} step={15} value={t.estimated_minutes ?? ""} onChange={(e) => set({ estimated_minutes: e.target.value ? Number(e.target.value) : null })} />
        </Field>
        {(projects.length > 0 || t.project_id) && (
          <Field label="Projekt">
            <NativeSelect value={t.project_id ?? ""} onChange={(e) => set({ project_id: e.target.value || null })}>
              <option value="">Kein Projekt</option>
              {projects.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
            </NativeSelect>
          </Field>
        )}
      </div>
      <div className="flex flex-wrap gap-5">
        <label className="flex items-center gap-2 text-sm">
          <Checkbox checked={t.is_submission} onCheckedChange={(v) => set({ is_submission: v === true })} /> Abgabe (wird eingereicht)
        </label>
        <label className="flex items-center gap-2 text-sm">
          <Checkbox checked={t.recurrence === "weekly"} onCheckedChange={(v) => set({ recurrence: v === true ? "weekly" : "none" })} /> Wöchentlich wiederholen
        </label>
      </div>
      <Field label="Beschreibung"><Textarea rows={3} value={t.description} onChange={(e) => set({ description: e.target.value })} /></Field>
      {existing && <Subtasks taskId={existing.id} />}
      <Field label="Notizen"><Textarea rows={2} value={t.notes} onChange={(e) => set({ notes: e.target.value })} /></Field>
    </FormDialog>
  )
}
