"use client"

import { useState } from "react"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { DeleteButton, Field, ModuleSelect, NativeSelect } from "@/components/common"
import { deleteRow, insertRow, updateRow, useTable } from "@/lib/db/store"
import { EXAM_TYPE } from "@/lib/meta"
import { toLocalInput } from "@/lib/dates"
import { closeDialog } from "@/lib/ui"
import type { Exam, NewRow } from "@/lib/types"
import { FormDialog } from "./form-dialog"

export function ExamForm({ initial }: { initial?: Partial<Exam> }) {
  const { rows: modules } = useTable("modules")
  const existing = initial?.id ? (initial as Exam) : null
  const [x, setX] = useState<NewRow<"exams">>(() => ({
    module_id: null, title: "", date: new Date(Date.now() + 14 * 86_400_000).toISOString(), exam_type: "klausur", room: "", topics: "", progress: 0, ...initial,
  }))
  const set = (p: Partial<NewRow<"exams">>) => setX((v) => ({ ...v, ...p }))

  return (
    <FormDialog
      title={existing ? "Prüfung bearbeiten" : "Neue Prüfung"}
      onSubmit={() => (existing ? updateRow("exams", existing.id, x) : insertRow("exams", x))}
      footerStart={existing && <DeleteButton onConfirm={async () => { await deleteRow("exams", existing.id); closeDialog() }} />}
    >
      <div className="grid grid-cols-2 gap-3">
        <Field label="Modul">
          <ModuleSelect value={x.module_id} modules={modules}
            onChange={(module_id) => set({ module_id, title: x.title || `Klausur ${modules.find((m) => m.id === module_id)?.name ?? ""}`.trim() })} />
        </Field>
        <Field label="Prüfungsart">
          <NativeSelect value={x.exam_type} onChange={(e) => set({ exam_type: e.target.value as Exam["exam_type"] })}>
            {Object.entries(EXAM_TYPE).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
          </NativeSelect>
        </Field>
        <Field label="Titel" className="col-span-2"><Input required value={x.title} onChange={(e) => set({ title: e.target.value })} /></Field>
        <Field label="Datum und Uhrzeit" className="col-span-2 sm:col-span-1"><Input type="datetime-local" required value={toLocalInput(x.date)} onChange={(e) => e.target.value && set({ date: new Date(e.target.value).toISOString() })} /></Field>
        <Field label="Raum"><Input value={x.room} onChange={(e) => set({ room: e.target.value })} /></Field>
        <Field label={`Vorbereitungsstand: ${x.progress} %`} className="col-span-2">
          <input type="range" min={0} max={100} step={5} value={x.progress} onChange={(e) => set({ progress: Number(e.target.value) })} className="accent-[var(--primary)]" />
        </Field>
      </div>
      <Field label="Relevante Themen (eines pro Zeile)"><Textarea rows={4} value={x.topics} onChange={(e) => set({ topics: e.target.value })} /></Field>
    </FormDialog>
  )
}
