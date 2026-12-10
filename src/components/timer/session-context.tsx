"use client"

import { Input } from "@/components/ui/input"
import { Field, ModuleSelect, NativeSelect } from "@/components/common"
import { useTable } from "@/lib/db/store"
import { setContext, useTimer } from "@/lib/timer"
import { cn } from "@/lib/utils"

/** What the current session is about: goal, module, task. Saved with the session. */
export function SessionContext({ className, compact }: { className?: string; compact?: boolean }) {
  const s = useTimer()
  const { rows: modules } = useTable("modules")
  const { rows: tasks } = useTable("tasks")
  const open = tasks.filter((t) => t.status !== "erledigt" && !t.archived && (!s.moduleId || t.module_id === s.moduleId))
  return (
    <div className={cn("grid gap-3", !compact && "sm:grid-cols-2", className)}>
      <Field label="Lernziel dieser Session" className={cn(!compact && "sm:col-span-2")}>
        <Input value={s.goal} onChange={(e) => setContext({ goal: e.target.value })} placeholder="z. B. Übungsblatt 6, Aufgabe 1–3" />
      </Field>
      <Field label="Modul">
        <ModuleSelect value={s.moduleId} onChange={(moduleId) => setContext({ moduleId, taskId: null })} modules={modules} />
      </Field>
      <Field label="Aufgabe">
        <NativeSelect value={s.taskId ?? ""} onChange={(e) => {
          const t = tasks.find((x) => x.id === e.target.value)
          setContext({ taskId: t?.id ?? null, moduleId: t?.module_id ?? s.moduleId, goal: s.goal || t?.title || "" })
        }}>
          <option value="">Keine Aufgabe</option>
          {open.map((t) => <option key={t.id} value={t.id}>{t.title}</option>)}
        </NativeSelect>
      </Field>
    </div>
  )
}
