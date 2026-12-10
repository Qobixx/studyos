"use client"

import { Download, Eye, File, FileArchive, FileCode2, FileImage, FileSpreadsheet, FileText, FolderInput, MoreHorizontal, Pencil, Presentation, Star, Trash2 } from "lucide-react"
import { useState } from "react"
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuSub, DropdownMenuSubContent, DropdownMenuSubTrigger, DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Input } from "@/components/ui/input"
import { Badge, ModuleTag } from "@/components/common"
import { updateRow, useTable } from "@/lib/db/store"
import { deleteDocument, fmtSize, openDocument } from "@/lib/files"
import { DOC_CATEGORY } from "@/lib/meta"
import { cn } from "@/lib/utils"
import type { DocumentCategory, Module, StudyDocument } from "@/lib/types"

export function fileIcon(name: string) {
  const ext = name.split(".").pop()?.toLowerCase() ?? ""
  if (ext === "pdf") return { Icon: FileText, color: "#f2555a" }
  if (["ppt", "pptx"].includes(ext)) return { Icon: Presentation, color: "#f0a740" }
  if (["xls", "xlsx", "csv"].includes(ext)) return { Icon: FileSpreadsheet, color: "#3ccf8e" }
  if (["doc", "docx", "txt", "md"].includes(ext)) return { Icon: FileText, color: "#4cc3ff" }
  if (["png", "jpg", "jpeg", "gif", "webp", "svg"].includes(ext)) return { Icon: FileImage, color: "#b197fc" }
  if (ext === "zip") return { Icon: FileArchive, color: "#8a90a2" }
  if (/^(java|py|js|ts|tsx|jsx|c|h|cpp|hpp|cs|sql|html|css|sh|kt|go|rs|json|ipynb)$/.test(ext)) return { Icon: FileCode2, color: "#7c7cff" }
  return { Icon: File, color: "#8a90a2" }
}

function Row({ doc, modules, onPreview }: { doc: StudyDocument; modules: Module[]; onPreview: () => void }) {
  const { rows: lectures } = useTable("lectures")
  const [renaming, setRenaming] = useState(false)
  const [name, setName] = useState(doc.name)
  const { Icon, color } = fileIcon(doc.name)
  const lecture = lectures.find((l) => l.id === doc.lecture_id)
  const commitRename = () => {
    setRenaming(false)
    if (name.trim() && name !== doc.name) void updateRow("documents", doc.id, { name: name.trim() })
  }
  return (
    <tr className="group border-b border-border/50 last:border-0 hover:bg-muted/30">
      <td className="py-2 pr-3 pl-3">
        <div className="flex items-center gap-3">
          <span className="flex size-8 shrink-0 items-center justify-center rounded-lg" style={{ background: `${color}1c`, color }}><Icon className="size-4" /></span>
          {renaming ? (
            <Input autoFocus value={name} onChange={(e) => setName(e.target.value)} onBlur={commitRename} onKeyDown={(e) => e.key === "Enter" && commitRename()} className="h-7" />
          ) : (
            <button onClick={onPreview} className="min-w-0 text-left">
              <span className="block truncate text-sm hover:underline">{doc.name}</span>
              {lecture && <span className="block text-xs text-muted-foreground">VL {String(lecture.number).padStart(2, "0")} · {lecture.title}</span>}
            </button>
          )}
          <button onClick={() => updateRow("documents", doc.id, { favorite: !doc.favorite })} aria-label={doc.favorite ? "Favorit entfernen" : "Als Favorit markieren"}
            className={cn("ml-auto shrink-0", doc.favorite ? "text-warning" : "text-muted-foreground opacity-0 group-hover:opacity-100")}>
            <Star className={cn("size-3.5", doc.favorite && "fill-current")} />
          </button>
        </div>
      </td>
      <td className="hidden pr-3 @2xl:table-cell">{doc.module_id ? <ModuleTag module={modules.find((m) => m.id === doc.module_id)} /> : <Badge className="bg-warning/10 text-warning">Inbox</Badge>}</td>
      <td className="hidden pr-3 text-xs text-muted-foreground @4xl:table-cell">{DOC_CATEGORY[doc.category]}</td>
      <td className="hidden pr-3 text-xs text-muted-foreground tabular-nums @lg:table-cell">{fmtSize(doc.size)}</td>
      <td className="hidden pr-3 text-xs text-muted-foreground tabular-nums @lg:table-cell">{new Date(doc.created_at).toLocaleDateString("de-DE")}</td>
      <td className="pr-2 text-right">
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button className="rounded-md p-1.5 text-muted-foreground hover:bg-muted hover:text-foreground" aria-label="Aktionen"><MoreHorizontal className="size-4" /></button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-52">
            <DropdownMenuItem onSelect={onPreview}><Eye /> Vorschau</DropdownMenuItem>
            <DropdownMenuItem onSelect={() => openDocument(doc, true)}><Download /> Herunterladen</DropdownMenuItem>
            <DropdownMenuItem onSelect={() => setRenaming(true)}><Pencil /> Umbenennen</DropdownMenuItem>
            <DropdownMenuSub>
              <DropdownMenuSubTrigger><FolderInput className="mr-2 size-4" /> Verschieben</DropdownMenuSubTrigger>
              <DropdownMenuSubContent className="max-h-80 overflow-y-auto">
                <DropdownMenuItem onSelect={() => updateRow("documents", doc.id, { module_id: null, lecture_id: null })}>Inbox</DropdownMenuItem>
                {modules.map((m) => <DropdownMenuItem key={m.id} onSelect={() => updateRow("documents", doc.id, { module_id: m.id, lecture_id: null })}>{m.name}</DropdownMenuItem>)}
                {doc.module_id && lectures.some((l) => l.module_id === doc.module_id) && <DropdownMenuSeparator />}
                {lectures.filter((l) => l.module_id === doc.module_id).sort((a, b) => a.number - b.number).map((l) => (
                  <DropdownMenuItem key={l.id} onSelect={() => updateRow("documents", doc.id, { lecture_id: l.id })}>VL {String(l.number).padStart(2, "0")} · {l.title}</DropdownMenuItem>
                ))}
              </DropdownMenuSubContent>
            </DropdownMenuSub>
            <DropdownMenuSub>
              <DropdownMenuSubTrigger><FileText className="mr-2 size-4" /> Kategorie</DropdownMenuSubTrigger>
              <DropdownMenuSubContent>
                {Object.entries(DOC_CATEGORY).map(([k, v]) => <DropdownMenuItem key={k} onSelect={() => updateRow("documents", doc.id, { category: k as DocumentCategory })}>{v}</DropdownMenuItem>)}
              </DropdownMenuSubContent>
            </DropdownMenuSub>
            <DropdownMenuSeparator />
            <DropdownMenuItem variant="destructive" onSelect={() => { if (confirm(`„${doc.name}“ endgültig löschen?`)) void deleteDocument(doc) }}><Trash2 /> Löschen</DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </td>
    </tr>
  )
}

export function DocumentTable({ docs, modules, onPreview }: { docs: StudyDocument[]; modules: Module[]; onPreview: (d: StudyDocument) => void }) {
  return (
    <div className="surface @container overflow-hidden">
      <table className="w-full table-fixed text-sm">
        <thead className="border-b text-left text-xs text-muted-foreground">
          <tr>
            <th className="py-2.5 pl-3 font-normal">Name</th>
            <th className="hidden w-44 font-normal @2xl:table-cell">Modul</th>
            <th className="hidden w-36 font-normal @4xl:table-cell">Kategorie</th>
            <th className="hidden w-20 font-normal @lg:table-cell">Größe</th>
            <th className="hidden w-24 font-normal @lg:table-cell">Datum</th>
            <th className="w-12" />
          </tr>
        </thead>
        <tbody>{docs.map((d) => <Row key={d.id} doc={d} modules={modules} onPreview={() => onPreview(d)} />)}</tbody>
      </table>
    </div>
  )
}
