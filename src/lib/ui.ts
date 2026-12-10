"use client"

import { useSyncExternalStore } from "react"
import type { CalendarEvent, CodeSnippet, Exam, Flashcard, Project, Semester, LearningGoal, Module, Note, Task } from "./types"

/** Global dialogs, so Quick Add / Command Palette can open forms from anywhere. */
export type DialogState =
  | { kind: "task"; initial?: Partial<Task> }
  | { kind: "module"; initial?: Partial<Module> }
  | { kind: "event"; initial?: Partial<CalendarEvent> }
  | { kind: "exam"; initial?: Partial<Exam> }
  | { kind: "note"; initial?: Partial<Note> }
  | { kind: "card"; initial?: Partial<Flashcard> }
  | { kind: "goal"; initial?: Partial<LearningGoal> }
  | { kind: "project"; initial?: Partial<Project> }
  | { kind: "snippet"; initial?: Partial<CodeSnippet> }
  | { kind: "semester"; initial?: Partial<Semester> }
  | { kind: "upload"; moduleId?: string | null; lectureId?: string | null; projectId?: string | null }
  | { kind: "palette" }
  | null

let state: DialogState = null
const listeners = new Set<() => void>()

export function openDialog(d: DialogState) {
  state = d
  listeners.forEach((l) => l())
}
export const closeDialog = () => openDialog(null)

export function useDialog(): DialogState {
  return useSyncExternalStore(
    (l) => (listeners.add(l), () => listeners.delete(l)),
    () => state,
    () => null,
  )
}
