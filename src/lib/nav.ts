import {
  Archive, BarChart3, Bot, BookMarked, BookOpen, CalendarDays, CalendarRange, CheckSquare, Code2, FileText,
  Files, FolderGit2, GraduationCap, Layers, LayoutDashboard, Library, NotebookPen, Presentation, Settings,
  SquareTerminal, Sun, Table2, Target, Timer, GitMerge,
  type LucideIcon,
} from "lucide-react"

export interface NavItem {
  label: string
  href: string
  icon: LucideIcon
  /** Set while the page is still on the roadmap: shows the planned phase instead of a fake page. */
  phase?: number
  planned?: string[]
  /** Optional feature that needs setup (e.g. a paid API key); shown as "optional" instead of "bald". */
  optional?: boolean
}

export interface NavSection {
  title: string
  items: NavItem[]
}

const soon = (slug: string) => `/geplant/${slug}`

export const NAV: NavSection[] = [
  {
    title: "Overview",
    items: [
      { label: "Dashboard", href: "/", icon: LayoutDashboard },
      { label: "Daily Planner", href: "/planer", icon: Sun },
      { label: "Kalender", href: "/kalender", icon: CalendarDays },
    ],
  },
  {
    title: "University",
    items: [
      { label: "Meine Module", href: "/module", icon: GraduationCap },
      { label: "Aufgaben & Abgaben", href: "/aufgaben", icon: CheckSquare },
      { label: "Vorlesungen", href: "/vorlesungen", icon: Presentation },
      { label: "Prüfungen", href: "/pruefungen", icon: BookMarked },
      { label: "Stundenplan", href: "/stundenplan", icon: Table2 },
      { label: "Semesterplanung", href: "/semester", icon: CalendarRange },
    ],
  },
  {
    title: "Knowledge",
    items: [
      { label: "Knowledge Base", href: "/wissen", icon: Library },
      { label: "Dateien", href: "/dateien", icon: Files },
      { label: "Lernnotizen", href: "/notizen", icon: NotebookPen },
      { label: "Karteikarten", href: "/karteikarten", icon: Layers },
      { label: "Zusammenfassungen", href: "/notizen?tag=Zusammenfassung", icon: FileText },
    ],
  },
  {
    title: "Study Tools",
    items: [
      { label: "Study Mode", href: "/study-mode", icon: BookOpen },
      { label: "Pomodoro Timer", href: "/pomodoro", icon: Timer },
      { label: "Lernstatistiken", href: "/statistiken", icon: BarChart3 },
      { label: "KI-Lernassistent", href: soon("ki"), icon: Bot, optional: true, planned: ["Fragen zu eigenen Unterlagen (RAG mit pgvector)", "Quellenangaben", "Karteikarten/Quiz aus Dokumenten", "Nicht eingerichtet: benötigt einen kostenpflichtigen API-Key (z. B. Anthropic) in .env.local"] },
    ],
  },
  {
    title: "Development",
    items: [
      { label: "Programmierprojekte", href: "/projekte", icon: FolderGit2 },
      { label: "Code Snippets", href: "/snippets", icon: Code2 },
      { label: "Developer Toolkit", href: "/toolkit", icon: SquareTerminal },
      { label: "GitHub", href: "/github", icon: GitMerge },
    ],
  },
  {
    title: "Personal",
    items: [
      { label: "Ziele", href: "/ziele", icon: Target },
      { label: "Archiv", href: "/archiv", icon: Archive },
      { label: "Einstellungen", href: "/einstellungen", icon: Settings },
    ],
  },
]

export const ALL_NAV = NAV.flatMap((s) => s.items)
