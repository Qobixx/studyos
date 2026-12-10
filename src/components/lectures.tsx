"use client"

import { Plus, Presentation, Upload, X } from "lucide-react"
import { useState, type FormEvent } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { EmptyState } from "@/components/common"
import { fileIcon } from "@/components/files/document-table"
import { fmtDate } from "@/lib/dates"
import { deleteRow, insertRow, useTable } from "@/lib/db/store"
import { openDialog } from "@/lib/ui"
import type { StudyDocument } from "@/lib/types"

/** Lectures of one module with their files (Vorlesung 01 → Folien.pdf, Übung.pdf …). */
export function LectureList({ moduleId, onPreview }: { moduleId: string; onPreview: (d: StudyDocument) => void }) {
  const { rows } = useTable("lectures")
  const { rows: docs } = useTable("documents")
  const lectures = rows.filter((l) => l.module_id === moduleId).sort((a, b) => a.number - b.number)
  const [title, setTitle] = useState("")
  const [date, setDate] = useState("")

  async function add(e: FormEvent) {
    e.preventDefault()
    if (!title.trim()) return
    await insertRow("lectures", { module_id: moduleId, number: (lectures.at(-1)?.number ?? 0) + 1, title: title.trim(), date: date || null })
    setTitle("")
    setDate("")
  }

  return (
    <div className="space-y-3">
      {lectures.length === 0 && <EmptyState icon={Presentation} title="Noch keine Vorlesungen" text="Lege Vorlesungen an und ordne ihnen Folien und Übungen zu." />}
      <ol className="space-y-2">
        {lectures.map((l) => {
          const files = docs.filter((d) => d.lecture_id === l.id)
          return (
            <li key={l.id} className="group rounded-xl border bg-muted/10 p-3">
              <div className="flex items-center gap-3">
                <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-muted text-xs font-semibold tabular-nums">{String(l.number).padStart(2, "0")}</span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium">{l.title}</p>
                  {l.date && <p className="text-xs text-muted-foreground">{fmtDate(l.date, { weekday: "short", day: "2-digit", month: "short", year: "numeric" })}</p>}
                </div>
                <Button variant="ghost" size="sm" onClick={() => openDialog({ kind: "upload", moduleId, lectureId: l.id })}><Upload /> Datei</Button>
                <button onClick={() => { if (confirm(`Vorlesung „${l.title}“ löschen? Dateien bleiben erhalten.`)) void deleteRow("lectures", l.id) }}
                  className="rounded p-1 text-muted-foreground opacity-0 hover:text-destructive group-hover:opacity-100" aria-label="Vorlesung löschen">
                  <X className="size-4" />
                </button>
              </div>
              {files.length > 0 && (
                <div className="mt-2 flex flex-wrap gap-1.5 pl-11">
                  {files.map((d) => {
                    const { Icon, color } = fileIcon(d.name)
                    return (
                      <button key={d.id} onClick={() => onPreview(d)} className="inline-flex max-w-60 items-center gap-1.5 rounded-md border bg-card px-2 py-1 text-xs hover:border-foreground/20">
                        <Icon className="size-3.5 shrink-0" style={{ color }} /> <span className="truncate">{d.name}</span>
                      </button>
                    )
                  })}
                </div>
              )}
            </li>
          )
        })}
      </ol>
      <form onSubmit={add} className="flex flex-wrap gap-2">
        <Input value={title} onChange={(e) => setTitle(e.target.value)} placeholder={`Vorlesung ${String((lectures.at(-1)?.number ?? 0) + 1).padStart(2, "0")}: Titel`} className="min-w-48 flex-1" />
        <Input type="date" value={date} onChange={(e) => setDate(e.target.value)} className="w-40" aria-label="Datum" />
        <Button type="submit" variant="outline"><Plus /> Vorlesung</Button>
      </form>
    </div>
  )
}
