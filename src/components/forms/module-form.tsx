"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { DeleteButton, Field, NativeSelect } from "@/components/common"
import { deleteRow, insertRow, updateRow, useTable } from "@/lib/db/store"
import { MODULE_COLORS, MODULE_ICONS, MODULE_STATUS } from "@/lib/meta"
import { closeDialog } from "@/lib/ui"
import { cn } from "@/lib/utils"
import type { Module, ModuleStatus, NewRow } from "@/lib/types"
import { FormDialog } from "./form-dialog"

export function ModuleForm({ initial }: { initial?: Partial<Module> }) {
  const router = useRouter()
  const { rows: semesters } = useTable("semesters")
  const existing = initial?.id ? (initial as Module) : null
  const [m, setM] = useState<NewRow<"modules">>({
    semester_id: semesters.find((s) => s.is_current)?.id ?? null, name: "", code: "", lecturer: "", ects: 5, description: "",
    color: MODULE_COLORS[0], icon: "code", status: "aktiv", progress: 0, importance: 2, exam_date: null, grade: null, ...initial,
  })
  const set = (p: Partial<NewRow<"modules">>) => setM((x) => ({ ...x, ...p }))

  async function save() {
    if (existing) await updateRow("modules", existing.id, m)
    else router.push(`/module/${(await insertRow("modules", m)).id}`)
  }

  return (
    <FormDialog
      title={existing ? "Modul bearbeiten" : "Neues Modul"}
      onSubmit={save}
      wide
      footerStart={existing && (
        <DeleteButton
          text="Das Modul wird gelöscht. Aufgaben, Notizen und Dateien bleiben erhalten (ohne Modulzuordnung). Tipp: Archivieren statt löschen."
          onConfirm={async () => { await deleteRow("modules", existing.id); closeDialog(); router.push("/module") }}
        />
      )}
    >
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        <Field label="Modulname" className="col-span-2"><Input autoFocus required value={m.name} onChange={(e) => set({ name: e.target.value })} placeholder="z. B. Betriebssysteme" /></Field>
        <Field label="Modulnummer"><Input value={m.code} onChange={(e) => set({ code: e.target.value })} placeholder="INF-301" /></Field>
        <Field label="Dozent" className="col-span-2"><Input value={m.lecturer} onChange={(e) => set({ lecturer: e.target.value })} /></Field>
        <Field label="ECTS"><Input type="number" min={0} max={30} value={m.ects} onChange={(e) => set({ ects: Number(e.target.value) })} /></Field>
        <Field label="Semester">
          <NativeSelect value={m.semester_id ?? ""} onChange={(e) => set({ semester_id: e.target.value || null })}>
            <option value="">Kein Semester</option>
            {semesters.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
          </NativeSelect>
        </Field>
        <Field label="Status">
          <NativeSelect value={m.status} onChange={(e) => set({ status: e.target.value as ModuleStatus })}>
            {Object.entries(MODULE_STATUS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
          </NativeSelect>
        </Field>
        <Field label="Wichtigkeit">
          <NativeSelect value={m.importance} onChange={(e) => set({ importance: Number(e.target.value) })}>
            <option value={1}>Niedrig</option><option value={2}>Mittel</option><option value={3}>Hoch</option>
          </NativeSelect>
        </Field>
        <Field label="Prüfungsdatum"><Input type="date" value={m.exam_date ?? ""} onChange={(e) => set({ exam_date: e.target.value || null })} /></Field>
        <Field label="Note (1,0–5,0)">
          <Input type="number" min={1} max={5} step={0.1} value={m.grade ?? ""} placeholder="–" onChange={(e) => set({ grade: e.target.value ? Math.min(5, Math.max(1, Math.round(Number(e.target.value) * 10) / 10)) : null })} />
        </Field>
        <Field label={`Lernfortschritt: ${m.progress} %`} className="col-span-2">
          <input type="range" min={0} max={100} step={5} value={m.progress} onChange={(e) => set({ progress: Number(e.target.value) })} className="mt-2 accent-[var(--primary)]" />
        </Field>
      </div>
      <Field label="Farbe">
        <div className="flex flex-wrap gap-2">
          {MODULE_COLORS.map((c) => (
            <button key={c} type="button" aria-label={`Farbe ${c}`} onClick={() => set({ color: c })}
              className={cn("size-6 rounded-full ring-offset-2 ring-offset-background transition", m.color === c && "ring-2 ring-foreground/70")} style={{ background: c }} />
          ))}
        </div>
      </Field>
      <Field label="Icon">
        <div className="flex flex-wrap gap-1.5">
          {Object.entries(MODULE_ICONS).map(([k, Icon]) => (
            <button key={k} type="button" aria-label={`Icon ${k}`} onClick={() => set({ icon: k })}
              className={cn("flex size-8 items-center justify-center rounded-lg border text-muted-foreground transition hover:text-foreground", m.icon === k && "border-transparent text-foreground")}
              style={m.icon === k ? { background: `${m.color}26`, color: m.color } : undefined}>
              <Icon className="size-4" />
            </button>
          ))}
        </div>
      </Field>
      <Field label="Beschreibung"><Textarea rows={3} value={m.description} onChange={(e) => set({ description: e.target.value })} /></Field>
    </FormDialog>
  )
}
