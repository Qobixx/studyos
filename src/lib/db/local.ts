import type { BaseRow, TableName } from "@/lib/types"
import { FOREIGN_KEYS, type Adapter } from "./adapter"

// shortcut: localStorage holds ~5 MB of rows; fine for a single student, switch to Supabase for real use.
const key = (table: string) => `studyos:${table}`

function read(table: string): BaseRow[] {
  try {
    return JSON.parse(localStorage.getItem(key(table)) ?? "[]") as BaseRow[]
  } catch {
    return []
  }
}

function write(table: string, rows: BaseRow[]) {
  localStorage.setItem(key(table), JSON.stringify(rows))
}

// File blobs live in IndexedDB (localStorage is too small for PDFs).
function idb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open("studyos-files", 1)
    req.onupgradeneeded = () => req.result.createObjectStore("files")
    req.onsuccess = () => resolve(req.result)
    req.onerror = () => reject(req.error)
  })
}

async function fileStore<T>(mode: IDBTransactionMode, fn: (s: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const db = await idb()
  return new Promise((resolve, reject) => {
    const req = fn(db.transaction("files", mode).objectStore("files"))
    req.onsuccess = () => resolve(req.result)
    req.onerror = () => reject(req.error)
  })
}

function cascadeDelete(table: string, id: string) {
  for (const fk of FOREIGN_KEYS[table] ?? []) {
    const rows = read(fk.table)
    const hit = rows.filter((r) => (r as unknown as Record<string, unknown>)[fk.column] === id)
    if (!hit.length) continue
    if (fk.onDelete === "cascade") {
      write(fk.table, rows.filter((r) => !hit.includes(r)))
      hit.forEach((r) => cascadeDelete(fk.table, r.id))
    } else {
      write(fk.table, rows.map((r) => (hit.includes(r) ? { ...r, [fk.column]: null } : r)))
    }
  }
}

export const localAdapter: Adapter = {
  mode: "local",
  async list(table) {
    return read(table)
  },
  async insert(table, row) {
    const now = new Date().toISOString()
    const full = { is_demo: false, ...row, id: crypto.randomUUID(), created_at: now, updated_at: now } as BaseRow
    write(table, [...read(table), full])
    return full
  },
  async update(table, id, patch) {
    const rows = read(table)
    const i = rows.findIndex((r) => r.id === id)
    if (i < 0) throw new Error("Eintrag nicht gefunden")
    rows[i] = { ...rows[i], ...patch, id, updated_at: new Date().toISOString() }
    write(table, rows)
    return rows[i]
  },
  async remove(table, id) {
    write(table, read(table).filter((r) => r.id !== id))
    cascadeDelete(table, id)
  },
  async removeDemo(table: TableName) {
    const rows = read(table)
    rows.filter((r) => r.is_demo).forEach((r) => cascadeDelete(table, r.id))
    write(table, read(table).filter((r) => !r.is_demo))
  },
  async uploadFile(path, file) {
    await fileStore("readwrite", (s) => s.put(file, path))
  },
  async fileUrl(path) {
    const blob = await fileStore<Blob | undefined>("readonly", (s) => s.get(path))
    if (!blob) throw new Error("Datei nicht im lokalen Speicher gefunden")
    return URL.createObjectURL(blob)
  },
  async removeFile(path) {
    await fileStore("readwrite", (s) => s.delete(path))
  },
}
