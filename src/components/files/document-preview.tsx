"use client"

import { Download, FileWarning, Loader2 } from "lucide-react"
import { useEffect, useState } from "react"
import ReactMarkdown from "react-markdown"
import remarkGfm from "remark-gfm"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { db } from "@/lib/db/store"
import { fileKind, fmtSize, openDocument } from "@/lib/files"
import type { StudyDocument } from "@/lib/types"

export function DocumentPreview({ doc, onClose }: { doc: StudyDocument | null; onClose: () => void }) {
  // Result is tagged with the doc id, so a stale result never shows for another file (no reset needed).
  const [res, setRes] = useState<{ id: string; url?: string; text?: string; error?: string } | null>(null)
  const kind = doc ? fileKind(doc) : "other"
  const cur = res && res.id === doc?.id ? res : null
  const url = cur?.url ?? null
  const text = cur?.text ?? null
  const error = cur?.error ?? null

  useEffect(() => {
    if (!doc) return
    let alive = true
    let objectUrl: string | null = null
    db.fileUrl(doc.storage_path)
      .then(async (u) => {
        if (u.startsWith("blob:")) objectUrl = u
        if (!alive) return
        if (fileKind(doc) === "text") setRes({ id: doc.id, text: await (await fetch(u)).text() })
        else setRes({ id: doc.id, url: u })
      })
      .catch((e: Error) => alive && setRes({ id: doc.id, error: e.message }))
    return () => { alive = false; if (objectUrl) URL.revokeObjectURL(objectUrl) }
  }, [doc])

  return (
    <Dialog open={!!doc} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="flex h-[88dvh] flex-col gap-3 p-4 sm:max-w-5xl">
        <DialogHeader className="flex-row items-center justify-between gap-4 pr-8">
          <div className="min-w-0">
            <DialogTitle className="truncate">{doc?.name}</DialogTitle>
            <DialogDescription>{doc && `${fmtSize(doc.size)} · ${new Date(doc.created_at).toLocaleDateString("de-DE")}`}</DialogDescription>
          </div>
          {doc && <Button variant="outline" size="sm" onClick={() => openDocument(doc, true)}><Download /> Herunterladen</Button>}
        </DialogHeader>
        <div className="min-h-0 flex-1 overflow-auto rounded-lg border bg-muted/20">
          {error ? (
            <Centered><FileWarning className="size-6 text-destructive" /><p className="text-sm">{error}</p></Centered>
          ) : kind === "office" || kind === "other" ? (
            <Centered>
              <FileWarning className="size-6 text-muted-foreground" />
              <p className="max-w-sm text-sm text-muted-foreground">
                {kind === "office"
                  ? "Office-Dateien (PowerPoint, Word, Excel) kann der Browser nicht direkt darstellen. Lade die Datei herunter oder exportiere sie als PDF für die Vorschau."
                  : "Für diesen Dateityp gibt es keine Vorschau."}
              </p>
              {doc && <Button size="sm" onClick={() => openDocument(doc, true)}><Download /> Herunterladen</Button>}
            </Centered>
          ) : text !== null ? (
            doc?.name.toLowerCase().endsWith(".md") ? (
              <article className="prose-study p-6"><ReactMarkdown remarkPlugins={[remarkGfm]}>{text}</ReactMarkdown></article>
            ) : (
              <pre className="p-4 font-mono text-xs leading-relaxed whitespace-pre-wrap">{text}</pre>
            )
          ) : !url ? (
            <Centered><Loader2 className="size-5 animate-spin text-muted-foreground" /></Centered>
          ) : kind === "pdf" ? (
            <iframe src={url} title={doc?.name} className="size-full" />
          ) : (
            // eslint-disable-next-line @next/next/no-img-element -- blob/signed URLs, no optimisation possible
            <img src={url} alt={doc?.name ?? ""} className="mx-auto max-h-full object-contain" />
          )}
        </div>
      </DialogContent>
    </Dialog>
  )
}

function Centered({ children }: { children: React.ReactNode }) {
  return <div className="flex h-full flex-col items-center justify-center gap-3 p-8 text-center">{children}</div>
}
