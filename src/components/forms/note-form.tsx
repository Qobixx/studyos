"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { Input } from "@/components/ui/input"
import { Field, ModuleSelect } from "@/components/common"
import { insertRow, useTable } from "@/lib/db/store"
import type { Note } from "@/lib/types"
import { FormDialog } from "./form-dialog"

/** Quick capture: creates the note and opens it in the editor. */
export function NoteForm({ initial }: { initial?: Partial<Note> }) {
  const router = useRouter()
  const { rows: modules } = useTable("modules")
  const [title, setTitle] = useState(initial?.title ?? "")
  const [moduleId, setModuleId] = useState<string | null>(initial?.module_id ?? null)
  const [tags, setTags] = useState((initial?.tags ?? []).join(", "))

  return (
    <FormDialog
      title="Neue Notiz"
      submitLabel="Erstellen und öffnen"
      onSubmit={async () => {
        const n = await insertRow("notes", {
          title, module_id: moduleId, project_id: initial?.project_id ?? null, content: initial?.content ?? "", pinned: false,
          tags: tags.split(",").map((t) => t.trim()).filter(Boolean),
        })
        router.push(`/notizen?note=${n.id}`)
      }}
    >
      <Field label="Titel"><Input autoFocus required value={title} onChange={(e) => setTitle(e.target.value)} placeholder="z. B. Deadlocks in Betriebssystemen" /></Field>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Modul"><ModuleSelect value={moduleId} onChange={setModuleId} modules={modules} /></Field>
        <Field label="Tags (kommagetrennt)"><Input value={tags} onChange={(e) => setTags(e.target.value)} placeholder="Zusammenfassung, SQL" /></Field>
      </div>
    </FormDialog>
  )
}
