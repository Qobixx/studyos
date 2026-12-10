"use client"

import { useState } from "react"
import { Input } from "@/components/ui/input"
import { DeleteButton, Field, ModuleSelect, NativeSelect } from "@/components/common"
import { deleteRow, insertRow, updateRow, useTable } from "@/lib/db/store"
import { closeDialog } from "@/lib/ui"
import type { LearningGoal, NewRow } from "@/lib/types"
import { FormDialog } from "./form-dialog"

export function GoalForm({ initial }: { initial?: Partial<LearningGoal> }) {
  const { rows: modules } = useTable("modules")
  const { rows: semesters } = useTable("semesters")
  const existing = initial?.id ? (initial as LearningGoal) : null
  const [g, setG] = useState<NewRow<"learning_goals">>(() => ({
    module_id: null, semester_id: semesters.find((s) => s.is_current)?.id ?? null, title: "", target_date: null, progress: 0, achieved_at: null, ...initial,
  }))
  const set = (p: Partial<NewRow<"learning_goals">>) => setG((v) => ({ ...v, ...p }))

  return (
    <FormDialog
      title={existing ? "Lernziel bearbeiten" : "Neues Lernziel"}
      onSubmit={() => {
        const row = { ...g, achieved_at: g.progress >= 100 ? (g.achieved_at ?? new Date().toISOString()) : null }
        return existing ? updateRow("learning_goals", existing.id, row) : insertRow("learning_goals", row)
      }}
      footerStart={existing && <DeleteButton onConfirm={async () => { await deleteRow("learning_goals", existing.id); closeDialog() }} />}
    >
      <Field label="Ziel"><Input autoFocus required value={g.title} onChange={(e) => set({ title: e.target.value })} placeholder="Bis Freitag SQL-JOINs sicher beherrschen" /></Field>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Modul (leer = Semesterziel)"><ModuleSelect value={g.module_id} onChange={(module_id) => set({ module_id })} modules={modules} /></Field>
        <Field label="Semester">
          <NativeSelect value={g.semester_id ?? ""} onChange={(e) => set({ semester_id: e.target.value || null })}>
            <option value="">Kein Semester</option>
            {semesters.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
          </NativeSelect>
        </Field>
        <Field label="Zieldatum"><Input type="date" value={g.target_date ?? ""} onChange={(e) => set({ target_date: e.target.value || null })} /></Field>
        <Field label={`Fortschritt: ${g.progress} %`}>
          <input type="range" min={0} max={100} step={5} value={g.progress} onChange={(e) => set({ progress: Number(e.target.value) })} className="mt-2 accent-[var(--primary)]" />
        </Field>
      </div>
    </FormDialog>
  )
}
