// Domain types. Field names match the SQL schema in supabase/migrations.

export interface BaseRow {
  id: string
  created_at: string
  updated_at: string
  /** Demo rows can be removed in one go (Einstellungen → Demodaten). */
  is_demo: boolean
}

export interface Semester extends BaseRow {
  name: string
  start_date: string
  end_date: string
  is_current: boolean
  archived: boolean
}

export type ModuleStatus = "geplant" | "aktiv" | "abgeschlossen" | "archiviert"

export interface Module extends BaseRow {
  semester_id: string | null
  name: string
  code: string
  lecturer: string
  ects: number
  description: string
  color: string
  icon: string
  status: ModuleStatus
  /** Self-assessed learning progress 0–100. */
  progress: number
  /** 1 = niedrig, 2 = mittel, 3 = hoch – used by the priority engine. */
  importance: number
  exam_date: string | null
  /** Final grade 1.0–5.0 once the module is finished. */
  grade: number | null
}

export interface Lecture extends BaseRow {
  module_id: string
  number: number
  title: string
  date: string | null
  /** Web links (e.g. slides in Moodle), shown next to uploaded files. Missing on old local rows. */
  links?: { title: string; url: string }[]
  /** Self-assessed understanding of the slides; null/missing = not rated. */
  understanding?: LectureUnderstanding | null
}

export type LectureUnderstanding = "nicht_verstanden" | "teilweise" | "verstanden"

export type TaskStatus = "offen" | "in_bearbeitung" | "erledigt"
export type Priority = "niedrig" | "mittel" | "hoch" | "dringend"
export type TaskCategory =
  | "uebung"
  | "hausarbeit"
  | "programmieraufgabe"
  | "projekt"
  | "praesentation"
  | "pruefungsvorbereitung"
  | "sonstiges"

export interface Task extends BaseRow {
  module_id: string | null
  project_id: string | null
  title: string
  description: string
  category: TaskCategory
  priority: Priority
  status: TaskStatus
  due_date: string | null
  estimated_minutes: number | null
  notes: string
  /** Abgabe (submission) instead of a plain task. */
  is_submission: boolean
  recurrence: "none" | "weekly"
  archived: boolean
  completed_at: string | null
}

export interface Subtask extends BaseRow {
  task_id: string
  title: string
  done: boolean
  position: number
}

export type EventType =
  | "vorlesung"
  | "uebung"
  | "tutorium"
  | "abgabe"
  | "klausur"
  | "lernsession"
  | "persoenlich"

export interface CalendarEvent extends BaseRow {
  module_id: string | null
  title: string
  type: EventType
  /** ISO date-time */
  start_at: string
  end_at: string
  location: string
  lecturer: string
  recurrence: "none" | "weekly"
  /** YYYY-MM-DD, last day of a weekly series */
  recurrence_until: string | null
  notes: string
}

export interface Exam extends BaseRow {
  module_id: string | null
  title: string
  /** ISO date-time */
  date: string
  exam_type: "klausur" | "muendlich" | "projekt" | "hausarbeit"
  room: string
  topics: string
  /** 0–100 */
  progress: number
}

export interface Note extends BaseRow {
  module_id: string | null
  project_id: string | null
  title: string
  content: string
  tags: string[]
  pinned: boolean
}

export type DocumentCategory = "folien" | "skript" | "uebung" | "abgabe" | "pruefung" | "sonstiges"

export interface StudyDocument extends BaseRow {
  module_id: string | null
  project_id: string | null
  lecture_id: string | null
  name: string
  mime_type: string
  size: number
  category: DocumentCategory
  storage_path: string
  favorite: boolean
}

export interface StudySession extends BaseRow {
  module_id: string | null
  task_id: string | null
  started_at: string
  duration_minutes: number
  kind: "pomodoro" | "frei"
  /** Notes written during a focus session. */
  notes: string
}

/**
 * basic = Vorder-/Rückseite, mc = Multiple Choice (back = richtige Antwort, options = Alternativen),
 * wahr_falsch (back = "wahr" | "falsch"), luecke = Lückentext ({{Lösung}} in front), code = Code-Frage.
 */
export type CardKind = "basic" | "mc" | "wahr_falsch" | "luecke" | "code"

export interface Flashcard extends BaseRow {
  module_id: string | null
  page_id: string | null
  front: string
  back: string
  topic: string
  tags: string[]
  kind: CardKind
  options: string[]
  // FSRS state (ts-fsrs Card)
  due: string
  stability: number
  difficulty: number
  scheduled_days: number
  learning_steps: number
  reps: number
  lapses: number
  /** 0 = neu, 1 = lernen, 2 = wiederholen, 3 = neu lernen */
  state: number
  last_review: string | null
}

export interface FlashcardReview extends BaseRow {
  flashcard_id: string
  /** 1 = nochmal, 2 = schwer, 3 = gut, 4 = leicht */
  rating: number
  reviewed_at: string
  elapsed_days: number
  scheduled_days: number
}

export interface LearningGoal extends BaseRow {
  module_id: string | null
  semester_id: string | null
  title: string
  target_date: string | null
  progress: number
  achieved_at: string | null
}

export type PlanKind = "aufgabe" | "lernen" | "pause"

export interface PlanItem extends BaseRow {
  /** YYYY-MM-DD */
  date: string
  /** Minutes after midnight */
  start_minute: number
  duration_minutes: number
  kind: PlanKind
  title: string
  task_id: string | null
  module_id: string | null
  page_id: string | null
  done: boolean
}

export type KnowledgeKind = "seite" | "zusammenfassung" | "definition" | "code" | "formel" | "pruefung" | "thema"
export type KnowledgeStatus = "nicht_gelernt" | "grundkenntnisse" | "in_bearbeitung" | "gut_verstanden" | "pruefungssicher"

export interface KnowledgePage extends BaseRow {
  module_id: string | null
  /** Parent page in the topic tree (null = top level of the module). */
  parent_id: string | null
  title: string
  content: string
  kind: KnowledgeKind
  status: KnowledgeStatus
  position: number
}

/** Directed link source → target, derived from [[Titel]] references in the source's content. */
export interface KnowledgeLink extends BaseRow {
  source_id: string
  target_id: string
}

export type ProjectStatus = "geplant" | "aktiv" | "pausiert" | "abgeschlossen"

export interface Project extends BaseRow {
  module_id: string | null
  name: string
  description: string
  status: ProjectStatus
  priority: Priority
  deadline: string | null
  team: string[]
  /** Only https://github.com/… links (checked in the database). */
  github_url: string | null
  documentation: string
}

export interface Milestone extends BaseRow {
  project_id: string
  title: string
  due_date: string | null
  done: boolean
  position: number
}

export interface CodeSnippet extends BaseRow {
  module_id: string | null
  project_id: string | null
  title: string
  language: string
  code: string
  description: string
  tags: string[]
}

export interface Tables {
  semesters: Semester
  modules: Module
  lectures: Lecture
  tasks: Task
  subtasks: Subtask
  events: CalendarEvent
  exams: Exam
  notes: Note
  documents: StudyDocument
  study_sessions: StudySession
  knowledge_pages: KnowledgePage
  knowledge_links: KnowledgeLink
  flashcards: Flashcard
  flashcard_reviews: FlashcardReview
  learning_goals: LearningGoal
  plan_items: PlanItem
  projects: Project
  milestones: Milestone
  code_snippets: CodeSnippet
}

export type TableName = keyof Tables
export type NewRow<T extends TableName> = Omit<Tables[T], keyof BaseRow> & Partial<Pick<BaseRow, "is_demo">>
