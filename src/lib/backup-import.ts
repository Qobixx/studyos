"use client"

import { FOREIGN_KEYS } from "./db/adapter"
import { ALL_TABLES, db, reloadAll } from "./db/store"
import { parseBackup, prepareRow } from "./backup"

/**
 * Restores a JSON backup by adding its rows. Rows that still exist (same id) are kept as they are, so importing
 * the same backup twice creates no duplicates. File rows are only restored when the stored file is still there.
 */
export async function importBackup(text: string) {
  const backup = parseBackup(text)
  const idMap = new Map<string, Map<string, string>>()
  const deferred: { table: (typeof ALL_TABLES)[number]; id: string; patch: Record<string, string> }[] = []
  let added = 0, kept = 0, skipped = 0
  // Rows already in the store keep their id, so references to them stay valid.
  for (const table of ALL_TABLES) idMap.set(table, new Map((await db.list(table)).map((r) => [r.id, r.id])))
  for (const table of ALL_TABLES) {
    const rows = backup.data[table]
    if (!Array.isArray(rows)) continue
    const map = idMap.get(table)!
    const existing = new Set(map.keys())
    for (const r of rows) {
      if (!r || typeof r.id !== "string") { skipped++; continue }
      if (existing.has(r.id)) { map.set(r.id, r.id); kept++; continue }
      if (table === "documents") {
        const ok = await db.fileUrl(String(r.storage_path)).then((u) => { if (u.startsWith("blob:")) URL.revokeObjectURL(u); return true }, () => false)
        if (!ok) { skipped++; continue }
      }
      const { row, deferred: d } = prepareRow(table, r, FOREIGN_KEYS, idMap)
      try {
        const saved = await db.insert(table, row)
        map.set(r.id, saved.id)
        if (Object.keys(d).length) deferred.push({ table, id: saved.id, patch: d })
        added++
      } catch {
        skipped++
      }
    }
  }
  for (const { table, id, patch } of deferred) {
    const mapped = Object.fromEntries(Object.entries(patch).map(([k, v]) => [k, idMap.get(table)?.get(v) ?? null]))
    await db.update(table, id, mapped).catch(() => undefined)
  }
  await reloadAll()
  return { added, kept, skipped }
}
