"use client"

import { useMemo, useState } from "react"
import { useSearchParams } from "next/navigation"
import { Files, Inbox, Search, Star, Upload } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { EmptyState, NativeSelect, Page, PageHeader, Skeleton } from "@/components/common"
import { DocumentPreview } from "@/components/files/document-preview"
import { DocumentTable } from "@/components/files/document-table"
import { useTable } from "@/lib/db/store"
import { uploadDocuments } from "@/lib/files"
import { DOC_CATEGORY } from "@/lib/meta"
import { openDialog } from "@/lib/ui"
import { cn } from "@/lib/utils"
import type { StudyDocument } from "@/lib/types"

type Folder = "alle" | "favoriten" | "inbox" | string // string = module id
type Sort = "neu" | "name" | "groesse"

export default function FilesPage() {
  const params = useSearchParams()
  const { rows: docs, loading } = useTable("documents")
  const { rows: modules } = useTable("modules")
  const { rows: lectures } = useTable("lectures")
  const [folder, setFolder] = useState<Folder>("alle")
  const [query, setQuery] = useState("")
  const [category, setCategory] = useState("")
  const [sort, setSort] = useState<Sort>("neu")
  const [picked, setPreview] = useState<StudyDocument | null>(null)
  const [urlDismissed, setUrlDismissed] = useState(false)
  const [dragOver, setDragOver] = useState(false)

  const preview = picked ?? (urlDismissed ? null : docs.find((x) => x.id === params.get("file")) ?? null)

  const shown = useMemo(() => {
    const q = query.toLowerCase()
    return docs
      .filter((d) => folder === "alle" || (folder === "favoriten" ? d.favorite : folder === "inbox" ? !d.module_id : d.module_id === folder))
      .filter((d) => (!category || d.category === category) && (!q || d.name.toLowerCase().includes(q)))
      .sort((a, b) => (sort === "name" ? a.name.localeCompare(b.name, "de") : sort === "groesse" ? b.size - a.size : b.created_at.localeCompare(a.created_at)))
  }, [docs, folder, query, category, sort])

  const moduleFolder = modules.find((m) => m.id === folder)
  // Inside a module: group by lecture, like a folder tree
  const groups = moduleFolder
    ? [
        ...lectures.filter((l) => l.module_id === moduleFolder.id).sort((a, b) => a.number - b.number)
          .map((l) => ({ key: l.id, title: `Vorlesung ${String(l.number).padStart(2, "0")} · ${l.title}`, docs: shown.filter((d) => d.lecture_id === l.id) })),
        { key: "rest", title: "Weitere Dateien", docs: shown.filter((d) => !d.lecture_id) },
      ].filter((g) => g.docs.length)
    : [{ key: "all", title: "", docs: shown }]

  const folders: { id: Folder; label: string; count: number; icon?: typeof Files; color?: string }[] = [
    { id: "alle", label: "Alle Dateien", count: docs.length, icon: Files },
    { id: "favoriten", label: "Favoriten", count: docs.filter((d) => d.favorite).length, icon: Star },
    { id: "inbox", label: "Unsortiert (Inbox)", count: docs.filter((d) => !d.module_id).length, icon: Inbox },
    ...modules.map((m) => ({ id: m.id, label: m.name, count: docs.filter((d) => d.module_id === m.id).length, color: m.color })),
  ]

  return (
    <Page>
      <PageHeader title="Dateien" description="Vorlesungsfolien, Skripte, Übungen und Abgaben an einem Ort"
        actions={<Button onClick={() => openDialog({ kind: "upload", moduleId: moduleFolder?.id ?? null })}><Upload /> Hochladen</Button>} />
      <div className="grid gap-5 lg:grid-cols-[230px_1fr]">
        <nav className="space-y-0.5" aria-label="Ordner">
          {folders.map((f) => (
            <button key={f.id} onClick={() => setFolder(f.id)}
              className={cn("flex h-8 w-full items-center gap-2.5 rounded-lg px-2.5 text-left text-[13px] text-muted-foreground transition-colors hover:bg-muted/50 hover:text-foreground", folder === f.id && "bg-muted text-foreground")}>
              {f.icon ? <f.icon className="size-4" /> : <span className="ml-1 size-2 rounded-full" style={{ background: f.color }} />}
              <span className="flex-1 truncate">{f.label}</span>
              <span className="text-xs tabular-nums">{f.count}</span>
            </button>
          ))}
        </nav>

        <div
          onDragOver={(e) => { if (e.dataTransfer.types.includes("Files")) { e.preventDefault(); setDragOver(true) } }}
          onDragLeave={() => setDragOver(false)}
          onDrop={(e) => {
            e.preventDefault(); setDragOver(false)
            void uploadDocuments(Array.from(e.dataTransfer.files), { module_id: moduleFolder?.id ?? null, lecture_id: null, category: "sonstiges" })
          }}
          className={cn("min-w-0 rounded-xl transition-shadow", dragOver && "ring-2 ring-primary/50")}
        >
          <div className="mb-3 flex flex-wrap items-center gap-2">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute top-2 left-2.5 size-4 text-muted-foreground" />
              <Input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Dateien durchsuchen…" className="pl-8" />
            </div>
            <NativeSelect value={category} onChange={(e) => setCategory(e.target.value)} className="w-40">
              <option value="">Alle Kategorien</option>
              {Object.entries(DOC_CATEGORY).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
            </NativeSelect>
            <NativeSelect value={sort} onChange={(e) => setSort(e.target.value as Sort)} className="w-36">
              <option value="neu">Neueste</option><option value="name">Name</option><option value="groesse">Größe</option>
            </NativeSelect>
          </div>
          {loading ? <Skeleton className="h-64" /> : shown.length === 0 ? (
            <EmptyState icon={Upload} title={docs.length ? "Keine Dateien in dieser Ansicht" : "Noch keine Dateien"} text="Ziehe Dateien hierher oder lade sie hoch. Ohne Modul landen sie in der Inbox."
              action={<Button size="sm" onClick={() => openDialog({ kind: "upload", moduleId: moduleFolder?.id ?? null })}><Upload /> Hochladen</Button>} />
          ) : (
            <div className="space-y-5">
              {groups.map((g) => (
                <section key={g.key}>
                  {g.title && <h3 className="mb-2 text-xs font-medium text-muted-foreground">{g.title}</h3>}
                  <DocumentTable docs={g.docs} modules={modules} onPreview={setPreview} />
                </section>
              ))}
            </div>
          )}
          <p className="mt-3 text-xs text-muted-foreground">Tipp: Dateien direkt in diesen Bereich ziehen, um sie hochzuladen.</p>
        </div>
      </div>
      <DocumentPreview doc={preview} onClose={() => { setPreview(null); setUrlDismissed(true) }} />
    </Page>
  )
}
