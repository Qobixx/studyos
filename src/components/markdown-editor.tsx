"use client"

import { Command } from "cmdk"
import { useRef, useState } from "react"
import {
  Bold, Code2, Columns2, Eye, FilePlus2, FileText, Heading2, ImagePlus, Italic, Link2, List, ListChecks, Loader2, Paperclip, Pencil, Sigma, Table,
} from "lucide-react"
import { Popover, PopoverAnchor, PopoverContent } from "@/components/ui/popover"
import { Segmented } from "@/components/common"
import { FILE_IMG, Markdown } from "@/components/markdown"
import { useTable } from "@/lib/db/store"
import { ACCEPT, uploadDocuments } from "@/lib/files"
import { linkify } from "@/lib/knowledge"
import { cn } from "@/lib/utils"

type Mode = "edit" | "split" | "preview"

const SNIPPETS: { icon: typeof Bold; label: string; before: string; after?: string }[] = [
  { icon: Heading2, label: "Überschrift", before: "\n## " },
  { icon: Bold, label: "Fett", before: "**", after: "**" },
  { icon: Italic, label: "Kursiv", before: "_", after: "_" },
  { icon: List, label: "Liste", before: "\n- " },
  { icon: ListChecks, label: "Checkliste", before: "\n- [ ] " },
  { icon: Table, label: "Tabelle", before: "\n| Spalte | Spalte |\n|---|---|\n| | |\n" },
  { icon: Code2, label: "Code-Block", before: "\n```java\n", after: "\n```\n" },
  { icon: Sigma, label: "Formel (LaTeX)", before: "$", after: "$" },
]

/**
 * Markdown editor with toolbar, live preview, [[internal links]] (type "[[" or use the link button)
 * and image/file attachments that are stored in Dateien.
 */
export function MarkdownEditor({ value, onChange, moduleId = null, placeholder }: {
  value: string
  onChange: (v: string) => void
  /** Attachments are filed under this module. */
  moduleId?: string | null
  placeholder?: string
}) {
  const [mode, setMode] = useState<Mode>("split")
  const [picker, setPicker] = useState<{ start: number; end: number } | null>(null)
  const [uploading, setUploading] = useState(false)
  const [search, setSearch] = useState("")
  const area = useRef<HTMLTextAreaElement>(null)
  const { rows: pages } = useTable("knowledge_pages")

  const replace = (start: number, end: number, text: string, select: [number, number] = [start + text.length, start + text.length]) => {
    const el = area.current
    onChange(value.slice(0, start) + text + value.slice(end))
    requestAnimationFrame(() => { el?.focus(); el?.setSelectionRange(...select) })
  }
  const wrap = (before: string, after = "") => {
    const el = area.current
    if (!el) return
    const { selectionStart: s, selectionEnd: e } = el
    replace(s, e, before + value.slice(s, e) + after, [s + before.length, e + before.length])
  }
  const link = (title: string) => {
    if (picker) replace(picker.start, picker.end, `[[${title}]]`)
    setPicker(null)
  }
  const openPicker = () => {
    const el = area.current
    setSearch("")
    setPicker({ start: el?.selectionStart ?? value.length, end: el?.selectionEnd ?? value.length })
  }

  const attach = async (files: FileList | null, imagesOnly: boolean) => {
    if (!files?.length) return
    const at = area.current?.selectionStart ?? value.length
    setUploading(true)
    try {
      const docs = await uploadDocuments(Array.from(files), { module_id: moduleId, lecture_id: null, category: "sonstiges" })
      const md = docs.map((d) => (d.mime_type.startsWith("image/") ? `![${d.name}](${FILE_IMG}${d.id})` : `[📎 ${d.name}](/dateien?file=${d.id})`)).join("\n")
      if (md) replace(at, at, `${imagesOnly ? "\n" : ""}${md}\n`)
    } finally {
      setUploading(false)
    }
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="flex flex-wrap items-center gap-0.5 border-b px-3 py-1.5">
        {mode !== "preview" && (
          <>
            {SNIPPETS.map((s) => (
              <button key={s.label} type="button" title={s.label} aria-label={s.label} onClick={() => wrap(s.before, s.after)} className="rounded-md p-1.5 text-muted-foreground hover:bg-muted hover:text-foreground">
                <s.icon className="size-4" />
              </button>
            ))}
            <span className="mx-1 h-4 w-px bg-border" />
            <Popover open={!!picker} onOpenChange={(o) => !o && setPicker(null)}>
              <PopoverAnchor asChild>
                <button type="button" title="Interner Link ([[)" aria-label="Interner Link" onClick={openPicker} className="rounded-md p-1.5 text-muted-foreground hover:bg-muted hover:text-foreground">
                  <Link2 className="size-4" />
                </button>
              </PopoverAnchor>
              <PopoverContent align="start" className="w-72 p-0" onCloseAutoFocus={(e) => { e.preventDefault(); area.current?.focus() }}>
                <Command loop>
                  <Command.Input autoFocus value={search} onValueChange={setSearch} placeholder="Wissensseite verlinken…" className="h-10 w-full border-b bg-transparent px-3 text-sm outline-none" />
                  <Command.List className="max-h-64 overflow-y-auto p-1">
                    <Command.Empty className="px-3 py-4 text-center text-xs text-muted-foreground">Keine Seite gefunden.</Command.Empty>
                    {search.trim() && !pages.some((p) => p.title.toLowerCase() === search.trim().toLowerCase()) && (
                      <Command.Item value={`neu ${search}`} onSelect={() => link(search.trim())} className="flex cursor-pointer items-center gap-2 rounded-md px-2 py-1.5 text-sm data-[selected=true]:bg-muted">
                        <FilePlus2 className="size-3.5 text-muted-foreground" /> <span className="truncate">Neue Seite „{search.trim()}“ verlinken</span>
                      </Command.Item>
                    )}
                    {pages.map((p) => (
                      <Command.Item key={p.id} value={p.title} onSelect={() => link(p.title)}
                        className="flex cursor-pointer items-center gap-2 rounded-md px-2 py-1.5 text-sm data-[selected=true]:bg-muted">
                        <FileText className="size-3.5 text-muted-foreground" /> <span className="truncate">{p.title}</span>
                      </Command.Item>
                    ))}
                  </Command.List>
                </Command>
              </PopoverContent>
            </Popover>
            <label title="Bild einfügen" className="cursor-pointer rounded-md p-1.5 text-muted-foreground hover:bg-muted hover:text-foreground">
              <ImagePlus className="size-4" /><span className="sr-only">Bild einfügen</span>
              <input type="file" accept="image/*" className="sr-only" onChange={(e) => { void attach(e.target.files, true); e.target.value = "" }} />
            </label>
            <label title="Datei anhängen" className="cursor-pointer rounded-md p-1.5 text-muted-foreground hover:bg-muted hover:text-foreground">
              <Paperclip className="size-4" /><span className="sr-only">Datei anhängen</span>
              <input type="file" accept={ACCEPT} multiple className="sr-only" onChange={(e) => { void attach(e.target.files, false); e.target.value = "" }} />
            </label>
            {uploading && <Loader2 className="ml-1 size-4 animate-spin text-muted-foreground" />}
          </>
        )}
        <div className="ml-auto">
          <Segmented<Mode> value={mode} onChange={setMode} options={[{ value: "edit", label: "Bearbeiten", icon: Pencil }, { value: "split", label: "Geteilt", icon: Columns2 }, { value: "preview", label: "Vorschau", icon: Eye }]} />
        </div>
      </div>
      <div className={cn("grid min-h-0 flex-1", mode === "split" && "md:grid-cols-2")}>
        {mode !== "preview" && (
          <textarea
            ref={area}
            value={value}
            onChange={(e) => {
              const v = e.target.value
              const at = e.target.selectionStart
              onChange(v)
              // Typing "[[" opens the page picker; the brackets are replaced by the chosen link.
              if (v.slice(at - 2, at) === "[[" && v.length > value.length) { setSearch(""); setPicker({ start: at - 2, end: at }) }
            }}
            placeholder={placeholder ?? "Schreibe in Markdown…\n\n# Überschrift\n- [ ] Checkliste\n$E = mc^2$\n[[Andere Seite]]"}
            className="min-h-[50dvh] resize-none bg-transparent p-5 font-mono text-[13px] leading-6 outline-none"
            spellCheck
          />
        )}
        {mode !== "edit" && (
          <div className={cn("min-w-0 overflow-y-auto p-6", mode === "split" && "border-l")}>
            {value ? <Markdown>{linkify(value, pages, moduleId)}</Markdown> : <p className="text-sm text-muted-foreground">Noch kein Inhalt.</p>}
          </div>
        )}
      </div>
    </div>
  )
}
