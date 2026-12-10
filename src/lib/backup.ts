// Backup restore planning (pure, tested). Rows get new ids on insert, so foreign keys are remapped.

export type FkMap = Record<string, { table: string; column: string }[]>
type Row = Record<string, unknown> & { id: string }

const SERVER_FIELDS = ["id", "user_id", "created_at", "updated_at"]

/** Foreign-key columns of `table`: column → parent table. */
export function fkColumns(fks: FkMap, table: string): Record<string, string> {
  const out: Record<string, string> = {}
  for (const [parent, children] of Object.entries(fks)) for (const c of children) if (c.table === table) out[c.column] = parent
  return out
}

/**
 * Turns a backup row into an insertable row: strips server fields and remaps foreign keys through `idMap`
 * (parent table → old id → new id). References to rows that are not in the backup or the store become null.
 * Self-references (e.g. knowledge_pages.parent_id) are returned in `deferred` to be set after all rows exist.
 */
export function prepareRow(table: string, row: Row, fks: FkMap, idMap: Map<string, Map<string, string>>) {
  const cols = fkColumns(fks, table)
  const out: Record<string, unknown> = {}
  const deferred: Record<string, string> = {}
  for (const [k, v] of Object.entries(row)) {
    if (SERVER_FIELDS.includes(k)) continue
    const parent = cols[k]
    if (parent && typeof v === "string") {
      if (parent === table) { deferred[k] = v; out[k] = null; continue }
      out[k] = idMap.get(parent)?.get(v) ?? null
    } else out[k] = v
  }
  return { row: out, deferred }
}

export interface Backup { app: string; version: number; data: Record<string, Row[]> }

export function parseBackup(text: string): Backup {
  const b = JSON.parse(text) as Backup
  if (b?.app !== "StudyOS" || typeof b.data !== "object" || !b.data) throw new Error("Keine StudyOS-Backupdatei.")
  return b
}
