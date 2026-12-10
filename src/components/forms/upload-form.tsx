"use client"

import { UploadCloud } from "lucide-react"
import { useState } from "react"
import { Field, ModuleSelect, NativeSelect } from "@/components/common"
import { useTable } from "@/lib/db/store"
import { ACCEPT, MAX_FILE_MB, fmtSize, uploadDocuments } from "@/lib/files"
import { DOC_CATEGORY } from "@/lib/meta"
import { cn } from "@/lib/utils"
import type { DocumentCategory } from "@/lib/types"
import { FormDialog } from "./form-dialog"

export function UploadForm({ moduleId = null, lectureId = null, projectId = null }: { moduleId?: string | null; lectureId?: string | null; projectId?: string | null }) {
  const { rows: modules } = useTable("modules")
  const { rows: lectures } = useTable("lectures")
  const [files, setFiles] = useState<File[]>([])
  const [module_id, setModule] = useState<string | null>(moduleId)
  const [lecture_id, setLecture] = useState<string | null>(lectureId)
  const [category, setCategory] = useState<DocumentCategory>("folien")
  const [over, setOver] = useState(false)

  return (
    <FormDialog
      title="Dateien hochladen"
      description={module_id ? undefined : "Ohne Modul landet die Datei in der Inbox (Unsortierte Dateien)."}
      submitLabel={files.length ? `${files.length} hochladen` : "Hochladen"}
      onSubmit={async () => {
        if (!files.length) throw new Error("no files")
        await uploadDocuments(files, { module_id, lecture_id, category, project_id: projectId })
      }}
    >
      <label
        onDragOver={(e) => { e.preventDefault(); setOver(true) }}
        onDragLeave={() => setOver(false)}
        onDrop={(e) => { e.preventDefault(); setOver(false); setFiles([...files, ...Array.from(e.dataTransfer.files)]) }}
        className={cn("flex cursor-pointer flex-col items-center gap-2 rounded-xl border border-dashed px-6 py-8 text-center transition-colors hover:bg-muted/40", over && "border-primary bg-primary/5")}
      >
        <UploadCloud className="size-6 text-muted-foreground" />
        <span className="text-sm">Dateien hierher ziehen oder <span className="text-primary">auswählen</span></span>
        <span className="text-xs text-muted-foreground">PDF, PowerPoint, Word, Excel, Bilder, ZIP, Text, Markdown, Code · max. {MAX_FILE_MB} MB</span>
        <input type="file" multiple accept={ACCEPT} className="sr-only" onChange={(e) => setFiles([...files, ...Array.from(e.target.files ?? [])])} />
      </label>
      {files.length > 0 && (
        <ul className="max-h-32 space-y-1 overflow-y-auto text-sm">
          {files.map((f, i) => (
            <li key={i} className="flex justify-between gap-2 rounded-md bg-muted/40 px-2.5 py-1.5">
              <span className="truncate">{f.name}</span>
              <span className="shrink-0 text-xs text-muted-foreground">{fmtSize(f.size)}</span>
            </li>
          ))}
        </ul>
      )}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        <Field label="Modul"><ModuleSelect value={module_id} onChange={(v) => { setModule(v); setLecture(null) }} modules={modules} emptyLabel="Inbox" /></Field>
        <Field label="Vorlesung">
          <NativeSelect value={lecture_id ?? ""} disabled={!module_id} onChange={(e) => setLecture(e.target.value || null)}>
            <option value="">Keine</option>
            {lectures.filter((l) => l.module_id === module_id).sort((a, b) => a.number - b.number).map((l) => (
              <option key={l.id} value={l.id}>{String(l.number).padStart(2, "0")} · {l.title}</option>
            ))}
          </NativeSelect>
        </Field>
        <Field label="Kategorie">
          <NativeSelect value={category} onChange={(e) => setCategory(e.target.value as DocumentCategory)}>
            {Object.entries(DOC_CATEGORY).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
          </NativeSelect>
        </Field>
      </div>
    </FormDialog>
  )
}
