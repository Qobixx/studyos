"use client"

import { useState } from "react"
import { toast } from "sonner"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { Checkbox } from "@/components/ui/checkbox"
import { DeleteButton, Field, ModuleSelect, NativeSelect } from "@/components/common"
import { deleteRow, insertRow, updateRow, useTable } from "@/lib/db/store"
import { EVENT_TYPE } from "@/lib/meta"
import { toLocalInput } from "@/lib/dates"
import { closeDialog } from "@/lib/ui"
import type { CalendarEvent, EventType, NewRow } from "@/lib/types"
import { FormDialog } from "./form-dialog"

function defaultStart() {
  const d = new Date()
  d.setHours(d.getHours() + 1, 0, 0, 0)
  return d.toISOString()
}

export function EventForm({ initial }: { initial?: Partial<CalendarEvent> }) {
  const { rows: modules } = useTable("modules")
  const existing = initial?.id ? (initial as CalendarEvent) : null
  const start = initial?.start_at ?? defaultStart()
  const [e, setE] = useState<NewRow<"events">>({
    module_id: null, title: "", type: "vorlesung", start_at: start, end_at: new Date(new Date(start).getTime() + 90 * 60_000).toISOString(),
    location: "", lecturer: "", recurrence: "none", recurrence_until: null, notes: "", ...initial,
  })
  const set = (p: Partial<NewRow<"events">>) => setE((x) => ({ ...x, ...p }))

  async function save() {
    if (new Date(e.end_at) <= new Date(e.start_at)) {
      toast.error("Das Ende muss nach dem Beginn liegen")
      throw new Error("invalid range")
    }
    if (existing) await updateRow("events", existing.id, e)
    else await insertRow("events", e)
  }
  const onModule = (module_id: string | null) => {
    const m = modules.find((x) => x.id === module_id)
    set({ module_id, title: e.title || m?.name || "", lecturer: e.lecturer || m?.lecturer || "" })
  }

  return (
    <FormDialog
      title={existing ? "Termin bearbeiten" : "Neuer Termin"}
      onSubmit={save}
      footerStart={existing && <DeleteButton onConfirm={async () => { await deleteRow("events", existing.id); closeDialog() }} />}
    >
      <div className="grid grid-cols-2 gap-3">
        <Field label="Modul"><ModuleSelect value={e.module_id} onChange={onModule} modules={modules} /></Field>
        <Field label="Art">
          <NativeSelect value={e.type} onChange={(x) => set({ type: x.target.value as EventType })}>
            {Object.entries(EVENT_TYPE).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
          </NativeSelect>
        </Field>
        <Field label="Titel" className="col-span-2"><Input required value={e.title} onChange={(x) => set({ title: x.target.value })} /></Field>
        <Field label="Beginn" className="col-span-2 sm:col-span-1"><Input type="datetime-local" required value={toLocalInput(e.start_at)} onChange={(x) => x.target.value && set({ start_at: new Date(x.target.value).toISOString() })} /></Field>
        <Field label="Ende" className="col-span-2 sm:col-span-1"><Input type="datetime-local" required value={toLocalInput(e.end_at)} onChange={(x) => x.target.value && set({ end_at: new Date(x.target.value).toISOString() })} /></Field>
        <Field label="Raum / Ort"><Input value={e.location} onChange={(x) => set({ location: x.target.value })} /></Field>
        <Field label="Dozent"><Input value={e.lecturer} onChange={(x) => set({ lecturer: x.target.value })} /></Field>
      </div>
      <div className="flex flex-wrap items-center gap-4">
        <label className="flex items-center gap-2 text-sm">
          <Checkbox checked={e.recurrence === "weekly"} onCheckedChange={(v) => set({ recurrence: v === true ? "weekly" : "none" })} /> Jede Woche wiederholen (Stundenplan)
        </label>
        {e.recurrence === "weekly" && (
          <label className="flex items-center gap-2 text-sm text-muted-foreground">
            bis <Input type="date" className="w-40" value={e.recurrence_until ?? ""} onChange={(x) => set({ recurrence_until: x.target.value || null })} />
          </label>
        )}
      </div>
      <Field label="Notizen"><Textarea rows={2} value={e.notes} onChange={(x) => set({ notes: x.target.value })} /></Field>
    </FormDialog>
  )
}
