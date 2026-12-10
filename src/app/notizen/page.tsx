"use client"

import { useEffect, useMemo, useRef, useState } from "react"
import { useRouter, useSearchParams } from "next/navigation"
import { Check, Download, FileUp, Loader2, NotebookPen, Pin, Plus, Search } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { DeleteButton, EmptyState, ModuleSelect, ModuleTag, NativeSelect, Page, PageHeader, Skeleton } from "@/components/common"
import { MarkdownEditor } from "@/components/markdown-editor"
import { deleteRow, insertRow, updateRow, useTable } from "@/lib/db/store"
import { openDialog } from "@/lib/ui"
import { cn } from "@/lib/utils"
import type { Module, Note } from "@/lib/types"

function Editor({ note, modules }: { note: Note; modules: Module[] }) {
  const [draft, setDraft] = useState(note)
  const [saving, setSaving] = useState<"idle" | "saving" | "saved">("idle")
  const router = useRouter()

  // Debounced autosave; pending edits are flushed when the editor closes so nothing is lost.
  const pending = useRef<Note | null>(null)
  const save = (d: Note) => {
    pending.current = null
    const { title, content, module_id, tags, pinned } = d
    return updateRow("notes", d.id, { title, content, module_id, tags, pinned }).catch(() => undefined)
  }
  const edit = (patch: Partial<Note>) => {
    setDraft((d) => ({ ...d, ...patch }))
    setSaving("saving")
  }
  useEffect(() => {
    if (draft === note) return
    pending.current = draft
    const t = setTimeout(async () => { await save(draft); setSaving("saved") }, 600)
    return () => clearTimeout(t)
  }, [draft]) // eslint-disable-line react-hooks/exhaustive-deps -- only react to local edits
  useEffect(() => () => { if (pending.current) void save(pending.current) }, [])

  const exportMd = () => {
    const a = document.createElement("a")
    a.href = URL.createObjectURL(new Blob([`# ${draft.title}\n\n${draft.content}`], { type: "text/markdown" }))
    a.download = `${draft.title.replace(/[^\wäöüÄÖÜß\- ]+/g, "_") || "notiz"}.md`
    a.click()
    URL.revokeObjectURL(a.href)
  }

  return (
    <div className="surface flex min-h-[70dvh] min-w-0 flex-col">
      <div className="flex flex-wrap items-center gap-2 border-b px-4 py-3">
        <Input value={draft.title} onChange={(e) => edit({ title: e.target.value })} aria-label="Titel"
          className="h-9 min-w-48 flex-1 border-transparent bg-transparent px-0 text-lg font-semibold shadow-none focus-visible:ring-0 dark:bg-transparent" />
        <span className="flex items-center gap-1 text-xs text-muted-foreground" aria-live="polite">
          {saving === "saving" ? <><Loader2 className="size-3 animate-spin" /> Speichert…</> : saving === "saved" ? <><Check className="size-3" /> Gespeichert</> : null}
        </span>
      </div>
      <div className="flex flex-wrap items-center gap-2 border-b px-4 py-2">
        <div className="w-48"><ModuleSelect value={draft.module_id} onChange={(module_id) => edit({ module_id })} modules={modules} /></div>
        <Input value={draft.tags.join(", ")} placeholder="Tags, kommagetrennt" aria-label="Tags" className="w-56"
          onChange={(e) => edit({ tags: e.target.value.split(",").map((t) => t.trim()).filter(Boolean) })} />
        <Button variant="ghost" size="sm" onClick={() => edit({ pinned: !draft.pinned })} className={cn(draft.pinned && "text-primary")}>
          <Pin className={cn(draft.pinned && "fill-current")} /> {draft.pinned ? "Angeheftet" : "Anheften"}
        </Button>
        <div className="ml-auto flex items-center">
          <Button variant="ghost" size="sm" onClick={exportMd}><Download /> Export</Button>
          <DeleteButton onConfirm={async () => { await deleteRow("notes", note.id); router.replace("/notizen") }} />
        </div>
      </div>
      <MarkdownEditor value={draft.content} onChange={(content) => edit({ content })} moduleId={draft.module_id} />
    </div>
  )
}

export default function NotesPage() {
  const params = useSearchParams()
  const router = useRouter()
  const { rows: notes, loading } = useTable("notes")
  const { rows: modules } = useTable("modules")
  const [query, setQuery] = useState("")
  const [moduleId, setModuleId] = useState("")
  const tag = params.get("tag")
  const selectedId = params.get("note")

  const shown = useMemo(() => {
    const q = query.toLowerCase()
    return notes
      .filter((n) => (!moduleId || n.module_id === moduleId) && (!tag || n.tags.includes(tag)) && (!q || `${n.title} ${n.content} ${n.tags.join(" ")}`.toLowerCase().includes(q)))
      .sort((a, b) => Number(b.pinned) - Number(a.pinned) || b.updated_at.localeCompare(a.updated_at))
  }, [notes, query, moduleId, tag])
  const selected = notes.find((n) => n.id === selectedId) ?? null

  const importMd = async (files: FileList | null) => {
    for (const f of Array.from(files ?? [])) {
      const text = await f.text()
      const m = text.match(/^#\s+(.+)\n+/)
      const n = await insertRow("notes", { title: m?.[1] ?? f.name.replace(/\.md$/i, ""), content: m ? text.slice(m[0].length) : text, module_id: moduleId || null, project_id: null, tags: [], pinned: false })
      router.push(`/notizen?note=${n.id}`)
    }
  }

  return (
    <Page className="max-w-[1600px]">
      <PageHeader
        title={tag ? `${tag === "Zusammenfassung" ? "Zusammenfassungen" : `Notizen · ${tag}`}` : "Lernnotizen"}
        description="Markdown mit Tabellen, Checklisten, Code und LaTeX-Formeln"
        actions={
          <>
            <label className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-lg border px-2.5 text-sm hover:bg-muted">
              <FileUp className="size-4" /> Import .md
              <input type="file" accept=".md,.markdown,.txt" multiple className="sr-only" onChange={(e) => importMd(e.target.files)} />
            </label>
            <Button onClick={() => openDialog({ kind: "note", initial: { tags: tag ? [tag] : [], module_id: moduleId || null } })}><Plus /> Neue Notiz</Button>
          </>
        }
      />
      <div className="grid gap-4 lg:grid-cols-[320px_1fr]">
        <div className="space-y-2">
          <div className="relative">
            <Search className="pointer-events-none absolute top-2 left-2.5 size-4 text-muted-foreground" />
            <Input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Volltextsuche…" className="pl-8" />
          </div>
          <NativeSelect value={moduleId} onChange={(e) => setModuleId(e.target.value)}>
            <option value="">Alle Module</option>
            {modules.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}
          </NativeSelect>
          {tag && <button className="text-xs text-muted-foreground hover:text-foreground" onClick={() => router.push("/notizen")}>Filter „{tag}“ entfernen ×</button>}
          {loading ? <Skeleton className="h-64" /> : shown.length === 0 ? (
            <p className="px-2 py-6 text-center text-sm text-muted-foreground">Keine Notizen gefunden.</p>
          ) : (
            <ul className="space-y-1">
              {shown.map((n) => (
                <li key={n.id}>
                  <button onClick={() => router.push(`/notizen?note=${n.id}${tag ? `&tag=${tag}` : ""}`)}
                    className={cn("w-full rounded-lg border border-transparent px-3 py-2.5 text-left transition-colors hover:bg-muted/40", n.id === selectedId && "border-border bg-muted/60")}>
                    <span className="flex items-center gap-1.5 text-sm font-medium">
                      {n.pinned && <Pin className="size-3 shrink-0 fill-current text-primary" />}
                      <span className="truncate">{n.title || "Ohne Titel"}</span>
                    </span>
                    <span className="mt-0.5 line-clamp-2 text-xs text-muted-foreground">{n.content.replace(/[#*`>$|\-[\]]/g, "").slice(0, 140) || "Leer"}</span>
                    <span className="mt-1.5 flex items-center justify-between gap-2">
                      <ModuleTag module={modules.find((m) => m.id === n.module_id)} />
                      <span className="text-[11px] text-muted-foreground">{new Date(n.updated_at).toLocaleDateString("de-DE")}</span>
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
        {selected ? (
          <Editor key={selected.id} note={selected} modules={modules} />
        ) : (
          <div className="surface flex min-h-[60dvh] items-center justify-center p-6">
            <EmptyState icon={NotebookPen} title="Wähle eine Notiz aus" text="Oder lege eine neue an. Änderungen werden automatisch gespeichert."
              action={<Button size="sm" onClick={() => openDialog({ kind: "note" })}><Plus /> Neue Notiz</Button>} />
          </div>
        )}
      </div>
    </Page>
  )
}
