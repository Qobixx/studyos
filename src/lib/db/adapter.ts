import type { BaseRow, TableName } from "@/lib/types"

/** Storage backend. Two implementations: Supabase (default when configured) and local browser storage. */
export interface Adapter {
  mode: "supabase" | "local"
  list(table: TableName): Promise<BaseRow[]>
  insert(table: TableName, row: Record<string, unknown>): Promise<BaseRow>
  update(table: TableName, id: string, patch: Record<string, unknown>): Promise<BaseRow>
  remove(table: TableName, id: string): Promise<void>
  removeDemo(table: TableName): Promise<void>
  uploadFile(path: string, file: File): Promise<void>
  /** URL to view/download a stored file. Short-lived for Supabase (signed URL). */
  fileUrl(path: string): Promise<string>
  removeFile(path: string): Promise<void>
}

/**
 * Foreign keys, mirrored from the SQL schema, so the local adapter behaves like Postgres
 * (`on delete cascade` / `on delete set null`).
 */
export const FOREIGN_KEYS: Record<string, { table: TableName; column: string; onDelete: "cascade" | "set null" }[]> = {
  semesters: [
    { table: "modules", column: "semester_id", onDelete: "set null" },
    { table: "learning_goals", column: "semester_id", onDelete: "set null" },
  ],
  modules: [
    { table: "lectures", column: "module_id", onDelete: "cascade" },
    { table: "tasks", column: "module_id", onDelete: "set null" },
    { table: "events", column: "module_id", onDelete: "set null" },
    { table: "exams", column: "module_id", onDelete: "set null" },
    { table: "notes", column: "module_id", onDelete: "set null" },
    { table: "documents", column: "module_id", onDelete: "set null" },
    { table: "study_sessions", column: "module_id", onDelete: "set null" },
    { table: "knowledge_pages", column: "module_id", onDelete: "set null" },
    { table: "flashcards", column: "module_id", onDelete: "set null" },
    { table: "learning_goals", column: "module_id", onDelete: "set null" },
    { table: "plan_items", column: "module_id", onDelete: "set null" },
    { table: "projects", column: "module_id", onDelete: "set null" },
    { table: "code_snippets", column: "module_id", onDelete: "set null" },
  ],
  projects: [
    { table: "milestones", column: "project_id", onDelete: "cascade" },
    { table: "tasks", column: "project_id", onDelete: "set null" },
    { table: "notes", column: "project_id", onDelete: "set null" },
    { table: "documents", column: "project_id", onDelete: "set null" },
    { table: "code_snippets", column: "project_id", onDelete: "set null" },
  ],
  lectures: [{ table: "documents", column: "lecture_id", onDelete: "set null" }],
  tasks: [
    { table: "subtasks", column: "task_id", onDelete: "cascade" },
    { table: "study_sessions", column: "task_id", onDelete: "set null" },
    { table: "plan_items", column: "task_id", onDelete: "cascade" },
  ],
  flashcards: [{ table: "flashcard_reviews", column: "flashcard_id", onDelete: "cascade" }],
  knowledge_pages: [
    { table: "flashcards", column: "page_id", onDelete: "set null" },
    { table: "plan_items", column: "page_id", onDelete: "set null" },
    { table: "knowledge_pages", column: "parent_id", onDelete: "set null" },
    { table: "knowledge_links", column: "source_id", onDelete: "cascade" },
    { table: "knowledge_links", column: "target_id", onDelete: "cascade" },
  ],
}
