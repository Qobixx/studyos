"use client"

import { Check, Link2, Paperclip, Pencil, Plus, Presentation, Upload, X } from "lucide-react"
import { toast } from "sonner"
import { useEffect, useRef, useState, type FormEvent } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import { EmptyState } from "@/components/common"
import { UnderstandingBar, UnderstandingPicker } from "@/components/understanding"
import { fileIcon } from "@/components/files/document-table"
import { fmtDate } from "@/lib/dates"
import { deleteRow, insertRow, updateRow, useTable } from "@/lib/db/store"
import { openDialog } from "@/lib/ui"
import { parseLink } from "@/lib/links"
import { moduleLectureFiles } from "@/lib/understanding"
import type { Lecture, StudyDocument } from "@/lib/types"

/** Lectures of one module with their files (Vorlesung 01 → Folien.pdf, Übung.pdf …). */
export function LectureList({ moduleId, onPreview }: { moduleId: string; onPreview: (d: StudyDocument) => void }) {
  const { rows } = useTable("lectures")
  const { rows: docs } = useTable("documents")
  const lectures = rows.filter((l) => l.module_id === moduleId).sort((a, b) => a.number - b.number)
  const [title, setTitle] = useState("")
  const [date, setDate] = useState("")
  const [linkFor, setLinkFor] = useState<string | null>(null)
  const [editing, setEditing] = useState<string | null>(null)
  const nextNumber = lectures.length + 1

  async function add(e: FormEvent) {
    e.preventDefault()
    if (!title.trim()) return
    await renumber(lectures) // closes gaps left by older deletes
    await insertRow("lectures", { module_id: moduleId, number: nextNumber, title: title.trim(), date: date || null })
    setTitle("")
    setDate("")
  }

  /** Delete a lecture and close the gap, so numbers stay 01, 02, 03 … without holes. */
  async function remove(l: Lecture) {
    if (!confirm(`Vorlesung „${l.title}“ löschen? Dateien bleiben erhalten.`)) return
    await deleteRow("lectures", l.id)
    await renumber(lectures.filter((x) => x.id !== l.id))
  }

  return (
    <div className="space-y-3">
      {lectures.length > 0 && <UnderstandingBar files={moduleLectureFiles(docs, moduleId)} label="Verständnis im Modul" compact />}
      {lectures.length === 0 && <EmptyState icon={Presentation} title="Noch keine Vorlesungen" text="Lege Vorlesungen an und ordne ihnen Folien und Übungen zu." />}
      <ol className="space-y-2">
        {lectures.map((l) => {
          const files = docs.filter((d) => d.lecture_id === l.id)
          return (
            <li key={l.id} className="group rounded-xl border bg-muted/10 p-3">
              <div className="flex items-center gap-3">
                <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-muted text-xs font-semibold tabular-nums">{String(l.number).padStart(2, "0")}</span>
                {editing === l.id ? <EditForm lecture={l} onDone={() => setEditing(null)} /> : (
                  <button type="button" onClick={() => setEditing(l.id)} className="min-w-0 flex-1 text-left" title="Namen bearbeiten">
                    <p className="truncate text-sm font-medium">{l.title}</p>
                    {l.date && <p className="text-xs text-muted-foreground">{fmtDate(l.date, { weekday: "short", day: "2-digit", month: "short", year: "numeric" })}</p>}
                  </button>
                )}
                {editing !== l.id && (
                  <button onClick={() => setEditing(l.id)} className="rounded p-1 text-muted-foreground hover:text-foreground sm:opacity-0 sm:group-hover:opacity-100" aria-label="Vorlesung umbenennen">
                    <Pencil className="size-4" />
                  </button>
                )}
                <DropdownMenu>
                  <DropdownMenuTrigger asChild><Button variant="ghost" size="sm"><Paperclip /> Datei</Button></DropdownMenuTrigger>
                  <DropdownMenuContent align="end" className="w-48" onCloseAutoFocus={(e) => e.preventDefault()}>
                    <DropdownMenuItem onSelect={() => openDialog({ kind: "upload", moduleId, lectureId: l.id })}><Upload /> Datei hochladen</DropdownMenuItem>
                    <DropdownMenuItem onSelect={() => setLinkFor(l.id)}><Link2 /> Link hinzufügen</DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
                <button onClick={() => void remove(l)}
                  className="rounded p-1 text-muted-foreground hover:text-destructive sm:opacity-0 sm:group-hover:opacity-100" aria-label="Vorlesung löschen">
                  <X className="size-4" />
                </button>
              </div>
              <div className="mt-2 pl-11">
                {files.length > 0
                  ? <UnderstandingBar files={files} label="Verständnis der Vorlesung" compact />
                  : <p className="text-xs text-muted-foreground">Füge eine Datei hinzu, um dein Verständnis zu bewerten.</p>}
              </div>
              {linkFor === l.id && <LinkForm lecture={l} onDone={() => setLinkFor(null)} />}
              {(l.links ?? []).length > 0 && (
                <div className="mt-2 flex flex-wrap gap-1.5 pl-11">
                  {(l.links ?? []).map((k, i) => (
                    <span key={i} className="group/link inline-flex max-w-60 items-center gap-1.5 rounded-md border bg-card px-2 py-1 text-xs hover:border-foreground/20">
                      <Link2 className="size-3.5 shrink-0 text-sky-400" />
                      <a href={k.url} target="_blank" rel="noopener noreferrer" className="truncate hover:underline" title={k.url}>{k.title}</a>
                      <button onClick={() => void updateRow("lectures", l.id, { links: (l.links ?? []).filter((_, j) => j !== i) })} className="text-muted-foreground hover:text-destructive" aria-label={`Link ${k.title} entfernen`}><X className="size-3" /></button>
                    </span>
                  ))}
                </div>
              )}
              {files.length > 0 && (
                <ul className="mt-2 space-y-1.5 pl-11">
                  {files.map((d) => {
                    const { Icon, color } = fileIcon(d.name)
                    return (
                      <li key={d.id} className="flex flex-wrap items-center gap-x-3 gap-y-1.5 rounded-md border bg-card px-2 py-1.5">
                        <button onClick={() => onPreview(d)} className="flex min-w-32 flex-1 items-center gap-1.5 text-left text-xs hover:underline" title={d.name}>
                          <Icon className="size-3.5 shrink-0" style={{ color }} /> <span className="truncate">{d.name}</span>
                        </button>
                        <UnderstandingPicker doc={d} />
                      </li>
                    )
                  })}
                </ul>
              )}
            </li>
          )
        })}
      </ol>
      <form onSubmit={add} className="flex flex-wrap gap-2">
        <Input value={title} onChange={(e) => setTitle(e.target.value)} placeholder={`Vorlesung ${String(nextNumber).padStart(2, "0")}: Titel`} className="min-w-48 flex-1" />
        <Input type="date" value={date} onChange={(e) => setDate(e.target.value)} className="w-40" aria-label="Datum" />
        <Button type="submit" variant="outline"><Plus /> Vorlesung</Button>
      </form>
    </div>
  )
}

/** Give the remaining lectures the numbers 1…n in their current order; only rows that change are saved. */
async function renumber(remaining: Lecture[]) {
  const sorted = [...remaining].sort((a, b) => a.number - b.number)
  await Promise.all(sorted.map((l, i) => (l.number === i + 1 ? null : updateRow("lectures", l.id, { number: i + 1 }))))
}

function EditForm({ lecture, onDone }: { lecture: Lecture; onDone: () => void }) {
  const [title, setTitle] = useState(lecture.title)
  const [date, setDate] = useState(lecture.date ?? "")
  async function save(e: FormEvent) {
    e.preventDefault()
    if (!title.trim()) return toast.error("Der Name darf nicht leer sein")
    if (title.trim() !== lecture.title || (date || null) !== lecture.date) await updateRow("lectures", lecture.id, { title: title.trim(), date: date || null })
    onDone()
  }
  return (
    <form onSubmit={save} onKeyDown={(e) => { if (e.key === "Escape") onDone() }} className="flex min-w-0 flex-1 flex-wrap items-center gap-2">
      <Input autoFocus value={title} onChange={(e) => setTitle(e.target.value)} aria-label="Name der Vorlesung" className="h-8 min-w-40 flex-1" />
      <Input type="date" value={date} onChange={(e) => setDate(e.target.value)} aria-label="Datum" className="h-8 w-40" />
      <Button type="submit" size="sm" aria-label="Speichern"><Check /></Button>
      <Button type="button" size="sm" variant="ghost" onClick={onDone} aria-label="Abbrechen"><X /></Button>
    </form>
  )
}

function LinkForm({ lecture, onDone }: { lecture: Lecture; onDone: () => void }) {
  const [url, setUrl] = useState("")
  const [name, setName] = useState("")
  const input = useRef<HTMLInputElement>(null)
  // autoFocus loses against the closing menu, which hands focus back; focus after it has closed.
  useEffect(() => { const t = setTimeout(() => input.current?.focus(), 50); return () => clearTimeout(t) }, [])
  async function save(e: FormEvent) {
    e.preventDefault()
    const href = parseLink(url)
    if (!href) return toast.error("Ungültiger Link", { description: "Bitte eine Adresse wie https://moodle.example.de/… eingeben." })
    await updateRow("lectures", lecture.id, { links: [...(lecture.links ?? []), { title: name.trim() || new URL(href).hostname, url: href }] })
    onDone()
  }
  return (
    <form onSubmit={save} className="mt-2 flex flex-wrap gap-2 pl-11">
      <Input ref={input} value={url} onChange={(e) => setUrl(e.target.value)} placeholder="https://…" aria-label="Link-Adresse" className="min-w-48 flex-[2]" />
      <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="Name (optional)" aria-label="Link-Name" className="min-w-32 flex-1" />
      <Button type="submit" size="sm">Speichern</Button>
      <Button type="button" size="sm" variant="ghost" onClick={onDone}>Abbrechen</Button>
    </form>
  )
}
