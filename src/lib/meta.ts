import {
  BookOpen, Boxes, Brain, Code2, Cpu, Database, FlaskConical, GitBranch, Globe, Network, Shield, Sigma,
  type LucideIcon,
} from "lucide-react"
import type { CardKind, ProjectStatus, DocumentCategory, EventType, KnowledgeKind, KnowledgeStatus, ModuleStatus, Priority, TaskCategory, TaskStatus } from "./types"

export const MODULE_ICONS: Record<string, LucideIcon> = {
  code: Code2, sigma: Sigma, database: Database, network: Network, cpu: Cpu, shield: Shield,
  globe: Globe, git: GitBranch, boxes: Boxes, book: BookOpen, flask: FlaskConical, brain: Brain,
}
export const moduleIcon = (name: string): LucideIcon => MODULE_ICONS[name] ?? BookOpen

export const MODULE_COLORS = ["#7072ff", "#a78bfa", "#38bdf8", "#34d399", "#f59e0b", "#f472b6", "#fb7185", "#22d3ee", "#a3e635"]

export const MODULE_STATUS: Record<ModuleStatus, string> = {
  geplant: "Geplant", aktiv: "Aktiv", abgeschlossen: "Abgeschlossen", archiviert: "Archiviert",
}

export const TASK_STATUS: Record<TaskStatus, string> = {
  offen: "Offen", in_bearbeitung: "In Bearbeitung", wartet: "Wartet", erledigt: "Erledigt",
}

export const PRIORITY: Record<Priority, { label: string; className: string }> = {
  niedrig: { label: "Niedrig", className: "text-muted-foreground bg-muted" },
  mittel: { label: "Mittel", className: "text-sky-400 bg-sky-400/10" },
  hoch: { label: "Hoch", className: "text-warning bg-warning/10" },
  dringend: { label: "Dringend", className: "text-destructive bg-destructive/10" },
}

export const TASK_CATEGORY: Record<TaskCategory, string> = {
  uebung: "Übung", hausarbeit: "Hausarbeit", programmieraufgabe: "Programmieraufgabe", projekt: "Projekt",
  praesentation: "Präsentation", pruefungsvorbereitung: "Prüfungsvorbereitung", sonstiges: "Sonstiges",
}

export const EVENT_TYPE: Record<EventType, string> = {
  vorlesung: "Vorlesung", uebung: "Übung", tutorium: "Tutorium", abgabe: "Abgabe", klausur: "Klausur",
  lernsession: "Lernsession", persoenlich: "Persönlich",
}

export const DOC_CATEGORY: Record<DocumentCategory, string> = {
  folien: "Vorlesungsfolien", skript: "Skript", uebung: "Übung", abgabe: "Abgabe", pruefung: "Prüfung", sonstiges: "Sonstiges",
}

export const EXAM_TYPE = { klausur: "Klausur", muendlich: "Mündlich", projekt: "Projekt", hausarbeit: "Hausarbeit" } as const

/** Ordered from weakest to strongest; `score` feeds progress bars (0–100). */
export const KNOWLEDGE_STATUS: Record<KnowledgeStatus, { label: string; color: string; score: number }> = {
  nicht_gelernt: { label: "Nicht gelernt", color: "#64748b", score: 0 },
  grundkenntnisse: { label: "Grundkenntnisse", color: "#f59e0b", score: 25 },
  in_bearbeitung: { label: "In Bearbeitung", color: "#38bdf8", score: 50 },
  gut_verstanden: { label: "Gut verstanden", color: "#a78bfa", score: 75 },
  pruefungssicher: { label: "Prüfungssicher", color: "#34d399", score: 100 },
}

export const KNOWLEDGE_KIND: Record<KnowledgeKind, string> = {
  seite: "Wissensseite", thema: "Themenübersicht", zusammenfassung: "Zusammenfassung", definition: "Definition",
  code: "Code-Beispiel", formel: "Formelsammlung", pruefung: "Prüfungsvorbereitung",
}

export const CARD_KIND: Record<CardKind, string> = {
  basic: "Frage & Antwort", code: "Code-Frage", mc: "Multiple Choice", wahr_falsch: "Wahr oder falsch", luecke: "Lückentext",
}

export const PROJECT_STATUS: Record<ProjectStatus, { label: string; className: string }> = {
  geplant: { label: "Geplant", className: "bg-muted text-muted-foreground" },
  aktiv: { label: "Aktiv", className: "bg-primary/15 text-primary" },
  pausiert: { label: "Pausiert", className: "bg-warning/15 text-warning" },
  abgeschlossen: { label: "Abgeschlossen", className: "bg-success/15 text-success" },
}
