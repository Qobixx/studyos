"use client"

import { useEffect, useSyncExternalStore } from "react"
import { toast } from "sonner"
import type { NewRow, TableName, Tables } from "@/lib/types"
import { FOREIGN_KEYS, type Adapter } from "./adapter"
import { localAdapter } from "./local"
import { supabaseAdapter, supabaseConfigured } from "./supabase"

export const db: Adapter = supabaseConfigured ? supabaseAdapter : localAdapter

interface Entry {
  rows: unknown[]
  status: "idle" | "loading" | "ready" | "error"
  error?: string
}

const cache = new Map<TableName, Entry>()
const listeners = new Set<() => void>()
const EMPTY: Entry = { rows: [], status: "idle" }

function set(table: TableName, entry: Entry) {
  cache.set(table, entry)
  listeners.forEach((l) => l())
}

export async function load(table: TableName) {
  const prev = cache.get(table)
  set(table, { rows: prev?.rows ?? [], status: prev?.status === "ready" ? "ready" : "loading" })
  try {
    set(table, { rows: await db.list(table), status: "ready" })
  } catch (e) {
    set(table, { rows: prev?.rows ?? [], status: "error", error: (e as Error).message })
  }
}

function subscribe(l: () => void) {
  listeners.add(l)
  return () => listeners.delete(l)
}

/** Reactive, cached rows of one table. Loads on first use. */
export function useTable<T extends TableName>(table: T) {
  const entry = useSyncExternalStore(subscribe, () => cache.get(table) ?? EMPTY, () => EMPTY)
  useEffect(() => {
    if (!cache.has(table)) void load(table)
  }, [table])
  return {
    rows: entry.rows as Tables[T][],
    loading: entry.status === "idle" || entry.status === "loading",
    error: entry.error,
  }
}

/** Current cached rows (empty if the table was never loaded). For actions outside React. */
export function cachedRows<T extends TableName>(table: T): Tables[T][] {
  return (cache.get(table)?.rows ?? []) as Tables[T][]
}

function fail(e: unknown): never {
  toast.error("Speichern fehlgeschlagen", { description: (e as Error).message })
  throw e
}

export async function insertRow<T extends TableName>(table: T, row: NewRow<T>): Promise<Tables[T]> {
  try {
    const saved = (await db.insert(table, row as Record<string, unknown>)) as Tables[T]
    set(table, { rows: [...(cache.get(table)?.rows ?? []), saved], status: "ready" })
    return saved
  } catch (e) {
    fail(e)
  }
}

export async function updateRow<T extends TableName>(table: T, id: string, patch: Partial<Tables[T]>) {
  const prev = cache.get(table)
  // Optimistic: drag-and-drop must feel instant.
  if (prev) set(table, { ...prev, rows: prev.rows.map((r) => ((r as { id: string }).id === id ? { ...(r as object), ...patch } : r)) })
  try {
    const saved = (await db.update(table, id, patch as Record<string, unknown>)) as Tables[T]
    const cur = cache.get(table)
    if (cur) set(table, { ...cur, rows: cur.rows.map((r) => ((r as { id: string }).id === id ? saved : r)) })
    return saved
  } catch (e) {
    if (prev) set(table, prev)
    fail(e)
  }
}

function dependents(table: TableName, seen = new Set<TableName>()): Set<TableName> {
  for (const fk of FOREIGN_KEYS[table] ?? []) {
    if (seen.has(fk.table)) continue // knowledge_pages references itself
    seen.add(fk.table)
    dependents(fk.table, seen)
  }
  return seen
}

export async function deleteRow(table: TableName, id: string) {
  try {
    await db.remove(table, id)
    const cur = cache.get(table)
    if (cur) set(table, { ...cur, rows: cur.rows.filter((r) => (r as { id: string }).id !== id) })
    await Promise.all([...dependents(table)].filter((t) => cache.has(t)).map(load))
  } catch (e) {
    fail(e)
  }
}

export const ALL_TABLES: TableName[] = [
  "semesters",
  "modules",
  "projects",
  "milestones",
  "lectures",
  "tasks",
  "subtasks",
  "events",
  "exams",
  "notes",
  "documents",
  "study_sessions",
  "knowledge_pages",
  "knowledge_links",
  "flashcards",
  "flashcard_reviews",
  "learning_goals",
  "plan_items",
  "code_snippets",
]

export async function reloadAll() {
  await Promise.all(ALL_TABLES.map(load))
}
