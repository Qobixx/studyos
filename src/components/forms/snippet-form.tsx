"use client"

import { useState } from "react"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { DeleteButton, Field, ModuleSelect, NativeSelect } from "@/components/common"
import { deleteRow, insertRow, updateRow, useTable } from "@/lib/db/store"
import { LANGUAGES } from "@/lib/highlight"
import { closeDialog } from "@/lib/ui"
import type { CodeSnippet, NewRow } from "@/lib/types"
import { FormDialog } from "./form-dialog"

export function SnippetForm({ initial }: { initial?: Partial<CodeSnippet> }) {
  const { rows: modules } = useTable("modules")
  const { rows: projects } = useTable("projects")
  const existing = initial?.id ? (initial as CodeSnippet) : null
  const [s, setS] = useState<NewRow<"code_snippets">>(() => ({
    module_id: null, project_id: null, title: "", language: "java", code: "", description: "", tags: [], ...initial,
  }))
  const [tags, setTags] = useState((initial?.tags ?? []).join(", "))
  const set = (p: Partial<NewRow<"code_snippets">>) => setS((v) => ({ ...v, ...p }))

  return (
    <FormDialog
      title={existing ? "Snippet bearbeiten" : "Neues Snippet"}
      wide
      onSubmit={() => {
        const row = { ...s, tags: tags.split(",").map((t) => t.trim()).filter(Boolean) }
        return existing ? updateRow("code_snippets", existing.id, row) : insertRow("code_snippets", row)
      }}
      footerStart={existing && <DeleteButton onConfirm={async () => { await deleteRow("code_snippets", existing.id); closeDialog() }} />}
    >
      <div className="grid gap-3 sm:grid-cols-[1fr_160px]">
        <Field label="Titel"><Input autoFocus required value={s.title} onChange={(e) => set({ title: e.target.value })} placeholder="Binäre Suche" /></Field>
        <Field label="Sprache">
          <NativeSelect value={s.language} onChange={(e) => set({ language: e.target.value })}>
            {Object.entries(LANGUAGES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
          </NativeSelect>
        </Field>
      </div>
      <Field label="Code">
        <Textarea required rows={12} spellCheck={false} value={s.code} onChange={(e) => set({ code: e.target.value })} className="font-mono text-[13px]"
          onKeyDown={(e) => {
            if (e.key !== "Tab") return
            e.preventDefault()
            const el = e.currentTarget
            const { selectionStart: a, selectionEnd: b } = el
            set({ code: `${s.code.slice(0, a)}  ${s.code.slice(b)}` })
            requestAnimationFrame(() => el.setSelectionRange(a + 2, a + 2))
          }} />
      </Field>
      <Field label="Beschreibung"><Textarea rows={2} value={s.description} onChange={(e) => set({ description: e.target.value })} placeholder="Wann nutze ich das? Laufzeit, Fallstricke …" /></Field>
      <div className="grid gap-3 sm:grid-cols-3">
        <Field label="Modul"><ModuleSelect value={s.module_id} onChange={(module_id) => set({ module_id })} modules={modules} /></Field>
        <Field label="Projekt">
          <NativeSelect value={s.project_id ?? ""} onChange={(e) => set({ project_id: e.target.value || null })}>
            <option value="">Kein Projekt</option>
            {projects.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
          </NativeSelect>
        </Field>
        <Field label="Tags (kommagetrennt)"><Input value={tags} onChange={(e) => setTags(e.target.value)} placeholder="Suche, Arrays" /></Field>
      </div>
    </FormDialog>
  )
}
