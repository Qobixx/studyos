"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { DeleteButton, Field, ModuleSelect, NativeSelect } from "@/components/common"
import { deleteRow, insertRow, updateRow, useTable } from "@/lib/db/store"
import { PRIORITY, PROJECT_STATUS } from "@/lib/meta"
import { closeDialog } from "@/lib/ui"
import type { NewRow, Priority, Project, ProjectStatus } from "@/lib/types"
import { FormDialog } from "./form-dialog"

const GITHUB = /^https:\/\/github\.com\/[\w.-]+(\/[\w.-]+)?\/?$/

export function ProjectForm({ initial }: { initial?: Partial<Project> }) {
  const router = useRouter()
  const { rows: modules } = useTable("modules")
  const existing = initial?.id ? (initial as Project) : null
  const [p, setP] = useState<NewRow<"projects">>(() => ({
    module_id: null, name: "", description: "", status: "aktiv", priority: "mittel", deadline: null, team: [], github_url: null, documentation: "", ...initial,
  }))
  const [team, setTeam] = useState((initial?.team ?? []).join(", "))
  const set = (v: Partial<NewRow<"projects">>) => setP((x) => ({ ...x, ...v }))
  const badUrl = !!p.github_url && !GITHUB.test(p.github_url)

  return (
    <FormDialog
      title={existing ? "Projekt bearbeiten" : "Neues Projekt"}
      onSubmit={async () => {
        if (badUrl) throw new Error("github")
        const row = { ...p, github_url: p.github_url?.trim() || null, team: team.split(",").map((t) => t.trim()).filter(Boolean) }
        if (existing) return updateRow("projects", existing.id, row)
        const created = await insertRow("projects", row)
        router.push(`/projekte/${created.id}`)
      }}
      footerStart={existing && <DeleteButton onConfirm={async () => { await deleteRow("projects", existing.id); closeDialog(); router.push("/projekte") }} />}
    >
      <Field label="Projektname"><Input autoFocus required value={p.name} onChange={(e) => set({ name: e.target.value })} placeholder="Softwaretechnik-Projekt: Mensa-App" /></Field>
      <Field label="Beschreibung"><Textarea rows={3} value={p.description} onChange={(e) => set({ description: e.target.value })} /></Field>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Modul"><ModuleSelect value={p.module_id} onChange={(module_id) => set({ module_id })} modules={modules} /></Field>
        <Field label="Deadline"><Input type="date" value={p.deadline ?? ""} onChange={(e) => set({ deadline: e.target.value || null })} /></Field>
        <Field label="Status">
          <NativeSelect value={p.status} onChange={(e) => set({ status: e.target.value as ProjectStatus })}>
            {Object.entries(PROJECT_STATUS).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
          </NativeSelect>
        </Field>
        <Field label="Priorität">
          <NativeSelect value={p.priority} onChange={(e) => set({ priority: e.target.value as Priority })}>
            {Object.entries(PRIORITY).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
          </NativeSelect>
        </Field>
      </div>
      <Field label="Teammitglieder (kommagetrennt)"><Input value={team} onChange={(e) => setTeam(e.target.value)} placeholder="Lena, Murat, Jonas" /></Field>
      <Field label="GitHub-Repository">
        <Input type="url" value={p.github_url ?? ""} onChange={(e) => set({ github_url: e.target.value })} placeholder="https://github.com/nutzer/repo" aria-invalid={badUrl} />
        {badUrl && <p className="text-xs text-destructive">Nur Links der Form https://github.com/nutzer/repo</p>}
      </Field>
    </FormDialog>
  )
}
