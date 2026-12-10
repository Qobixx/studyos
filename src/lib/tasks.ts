"use client"

import { addDays, isoDate, parseDate } from "./dates"
import { db, insertRow, reloadAll, updateRow } from "./db/store"
import type { Task, TaskStatus } from "./types"

/** One-time upgrade of locally stored tasks: the status "wartet" no longer exists (Supabase: migration 0005). */
export async function migrateRemovedStatus() {
  const old = (await db.list("tasks")).filter((t) => (t as { status?: string }).status === "wartet")
  for (const t of old) await db.update("tasks", t.id, { status: "in_bearbeitung" })
  if (old.length) await reloadAll()
}

/** Status change incl. completed_at and creation of the next instance of a weekly task. */
export async function setTaskStatus(task: Task, status: TaskStatus) {
  if (task.status === status) return
  const done = status === "erledigt"
  await updateRow("tasks", task.id, { status, completed_at: done ? new Date().toISOString() : null })
  if (done && task.status !== "erledigt" && task.recurrence === "weekly" && task.due_date) {
    // eslint-disable-next-line @typescript-eslint/no-unused-vars -- strip server-managed fields
    const { id, created_at, updated_at, ...rest } = task
    await insertRow("tasks", { ...rest, status: "offen", completed_at: null, due_date: isoDate(addDays(parseDate(task.due_date), 7)) })
  }
}
