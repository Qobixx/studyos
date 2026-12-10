"use client"

import { toast } from "sonner"
import { db, deleteRow, insertRow } from "./db/store"
import type { DocumentCategory, StudyDocument } from "./types"

export const MAX_FILE_MB = 50

const ALLOWED = /\.(pdf|pptx?|docx?|xlsx?|png|jpe?g|gif|webp|svg|zip|txt|md|markdown|csv|json|java|py|js|ts|tsx|jsx|c|h|cpp|hpp|cs|sql|html|css|sh|kt|go|rs|ipynb)$/i
export const ACCEPT = ".pdf,.ppt,.pptx,.doc,.docx,.xls,.xlsx,.png,.jpg,.jpeg,.gif,.webp,.svg,.zip,.txt,.md,.csv,.json,.java,.py,.js,.ts,.tsx,.jsx,.c,.h,.cpp,.hpp,.cs,.sql,.html,.css,.sh,.kt,.go,.rs,.ipynb"

export async function uploadDocuments(files: File[], meta: { module_id: string | null; lecture_id: string | null; category: DocumentCategory; project_id?: string | null }) {
  const saved: StudyDocument[] = []
  for (const file of files) {
    if (!ALLOWED.test(file.name)) {
      toast.error(`${file.name}: Dateityp wird nicht unterstützt`)
      continue
    }
    if (file.size > MAX_FILE_MB * 1024 * 1024) {
      toast.error(`${file.name}: größer als ${MAX_FILE_MB} MB`)
      continue
    }
    const storage_path = `${crypto.randomUUID()}-${file.name.replace(/[^\w.\-]+/g, "_")}`
    try {
      await db.uploadFile(storage_path, file)
    } catch (e) {
      toast.error(`Upload fehlgeschlagen: ${file.name}`, { description: (e as Error).message })
      continue
    }
    saved.push(await insertRow("documents", { project_id: null, ...meta, name: file.name, mime_type: file.type || "application/octet-stream", size: file.size, storage_path, favorite: false }))
  }
  if (saved.length) toast.success(saved.length === 1 ? "Datei hochgeladen" : `${saved.length} Dateien hochgeladen`)
  return saved
}

export async function deleteDocument(doc: StudyDocument) {
  await db.removeFile(doc.storage_path).catch(() => undefined) // row removal must not be blocked by a missing blob
  await deleteRow("documents", doc.id)
}

export async function openDocument(doc: StudyDocument, download = false) {
  try {
    const url = await db.fileUrl(doc.storage_path)
    const a = document.createElement("a")
    a.href = url
    a.target = "_blank"
    a.rel = "noopener"
    if (download) a.download = doc.name
    a.click()
  } catch (e) {
    toast.error("Datei konnte nicht geöffnet werden", { description: (e as Error).message })
  }
}

export function fileKind(doc: Pick<StudyDocument, "name" | "mime_type">): "pdf" | "image" | "text" | "office" | "other" {
  const n = doc.name.toLowerCase()
  if (n.endsWith(".pdf")) return "pdf"
  if (doc.mime_type.startsWith("image/")) return "image"
  if (/\.(pptx?|docx?|xlsx?)$/.test(n)) return "office"
  if (doc.mime_type.startsWith("text/") || /\.(md|txt|csv|json|java|py|js|ts|tsx|jsx|c|h|cpp|hpp|cs|sql|html|css|sh|kt|go|rs)$/.test(n)) return "text"
  return "other"
}

export function fmtSize(bytes: number) {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 ** 2) return `${(bytes / 1024).toFixed(0)} KB`
  return `${(bytes / 1024 ** 2).toFixed(1)} MB`
}
