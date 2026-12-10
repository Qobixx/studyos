"use client"

import { useState } from "react"
import { Input } from "@/components/ui/input"
import { Checkbox } from "@/components/ui/checkbox"
import { DeleteButton, Field } from "@/components/common"
import { cachedRows, deleteRow, insertRow, updateRow } from "@/lib/db/store"
import { closeDialog } from "@/lib/ui"
import type { NewRow, Semester } from "@/lib/types"
import { FormDialog } from "./form-dialog"

/** Makes `id` the only current semester. */
export async function setCurrentSemester(id: string) {
  for (const s of cachedRows("semesters")) if (s.is_current && s.id !== id) await updateRow("semesters", s.id, { is_current: false })
  await updateRow("semesters", id, { is_current: true })
}

export function SemesterForm({ initial }: { initial?: Partial<Semester> }) {
  const existing = initial?.id ? (initial as Semester) : null
  const [s, setS] = useState<NewRow<"semesters">>(() => ({ name: "", start_date: "", end_date: "", is_current: false, archived: false, ...initial }))
  const set = (v: Partial<NewRow<"semesters">>) => setS((x) => ({ ...x, ...v }))
  const badRange = !!s.start_date && !!s.end_date && s.end_date < s.start_date

  return (
    <FormDialog
      title={existing ? "Semester bearbeiten" : "Neues Semester"}
      onSubmit={async () => {
        if (badRange) throw new Error("range")
        const { is_current, ...rest } = s
        const row = existing ? (await updateRow("semesters", existing.id, rest), existing) : await insertRow("semesters", { ...rest, is_current: false })
        if (is_current) await setCurrentSemester(row.id)
      }}
      footerStart={existing && <DeleteButton text="Das Semester wird gelöscht. Module, Aufgaben und Dateien bleiben erhalten, sind danach aber keinem Semester mehr zugeordnet." onConfirm={async () => { await deleteRow("semesters", existing.id); closeDialog() }} />}
    >
      <Field label="Name"><Input autoFocus required value={s.name} onChange={(e) => set({ name: e.target.value })} placeholder="Sommersemester 2027" /></Field>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Beginn"><Input type="date" required value={s.start_date} onChange={(e) => set({ start_date: e.target.value })} /></Field>
        <Field label="Ende"><Input type="date" required value={s.end_date} onChange={(e) => set({ end_date: e.target.value })} aria-invalid={badRange} /></Field>
      </div>
      {badRange && <p className="text-xs text-destructive">Das Ende liegt vor dem Beginn.</p>}
      <label className="flex items-center gap-2 text-sm"><Checkbox checked={s.is_current} onCheckedChange={(v) => set({ is_current: v === true })} /> Aktuelles Semester</label>
    </FormDialog>
  )
}
