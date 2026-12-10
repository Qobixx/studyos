"use client"

import { addDays, isoDate, parseDate } from "./dates"
import { insertRow, updateRow } from "./db/store"
import type { Task, TaskStatus } from "./types"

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
