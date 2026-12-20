"use client"

import { AnimatePresence, motion } from "framer-motion"
import { usePathname, useRouter } from "next/navigation"
import { useEffect, useState, useSyncExternalStore, type ReactNode } from "react"
import { Toaster } from "@/components/ui/sonner"
import { TooltipProvider } from "@/components/ui/tooltip"
import { EventForm } from "@/components/forms/event-form"
import { ExamForm } from "@/components/forms/exam-form"
import { ModuleForm } from "@/components/forms/module-form"
import { NoteForm } from "@/components/forms/note-form"
import { TaskForm } from "@/components/forms/task-form"
import { UploadForm } from "@/components/forms/upload-form"
import { useAuth } from "@/lib/auth"
import { db } from "@/lib/db/store"
import { CardForm } from "@/components/forms/card-form"
import { GoalForm } from "@/components/forms/goal-form"
import { ProjectForm } from "@/components/forms/project-form"
import { SnippetForm } from "@/components/forms/snippet-form"
import { SemesterForm } from "@/components/forms/semester-form"
import { TimerHost } from "@/components/timer/timer"
import { seedDemoData, upgradeDemoData } from "@/lib/demo"
import { migrateRemovedStatus } from "@/lib/tasks"
import { openDialog, useDialog } from "@/lib/ui"
import { CommandPalette } from "./command-palette"
import { LoginScreen } from "./login"
import { Sidebar } from "./sidebar"
import { Topbar } from "./topbar"

function DialogHost() {
  const d = useDialog()
  if (!d) return null
  switch (d.kind) {
    case "task": return <TaskForm key={d.initial?.id ?? "new"} initial={d.initial} />
    case "module": return <ModuleForm initial={d.initial} />
    case "event": return <EventForm initial={d.initial} />
    case "exam": return <ExamForm initial={d.initial} />
    case "note": return <NoteForm initial={d.initial} />
    case "card": return <CardForm key={d.initial?.id ?? "new"} initial={d.initial} />
    case "goal": return <GoalForm key={d.initial?.id ?? "new"} initial={d.initial} />
    case "project": return <ProjectForm key={d.initial?.id ?? "new"} initial={d.initial} />
    case "snippet": return <SnippetForm key={d.initial?.id ?? "new"} initial={d.initial} />
    case "semester": return <SemesterForm key={d.initial?.id ?? "new"} initial={d.initial} />
    case "upload": return <UploadForm moduleId={d.moduleId} lectureId={d.lectureId} projectId={d.projectId} />
    default: return null
  }
}

const useMounted = () => useSyncExternalStore(() => () => {}, () => true, () => false)

function useShortcuts() {
  const router = useRouter()
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const mod = e.metaKey || e.ctrlKey
      const typing = (e.target as HTMLElement)?.closest("input, textarea, select, [contenteditable=true]")
      if (mod && e.key.toLowerCase() === "k") { e.preventDefault(); openDialog({ kind: "palette" }) }
      else if (mod && e.key === ",") { e.preventDefault(); router.push("/einstellungen") }
      else if (!typing && !mod && !e.altKey) {
        // Linear-style single-key shortcuts
        const map: Record<string, () => void> = {
          c: () => openDialog({ kind: "task" }), n: () => openDialog({ kind: "note" }), u: () => openDialog({ kind: "upload" }),
        }
        if (map[e.key] && !document.querySelector("[role=dialog]")) { e.preventDefault(); map[e.key]() }
      }
    }
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [router])
}

function useFirstRunDemo(enabled: boolean) {
  useEffect(() => {
    if (!enabled || db.mode !== "local") return
    void migrateRemovedStatus()
    if (localStorage.getItem("studyos:seeded")) { void upgradeDemoData(); return }
    localStorage.setItem("studyos:seeded", "1")
    db.list("modules").then((m) => (m.length ? undefined : seedDemoData()))
  }, [enabled])
}

export function AppShell({ children }: { children: ReactNode }) {
  const mounted = useMounted()
  const auth = useAuth()
  const pathname = usePathname()
  const [collapsedPref, setCollapsed] = useState<boolean | null>(null)
  const collapsed = collapsedPref ?? (mounted && localStorage.getItem("studyos:sidebar") === "collapsed")
  const [mobileOpen, setMobileOpen] = useState(false)
  useShortcuts()
  useFirstRunDemo(mounted && auth.status === "local")

  // All data is user-specific and loaded in the browser, so nothing is server-rendered behind this gate.
  if (!mounted || auth.status === "loading") {
    return <div className="flex h-dvh items-center justify-center"><div className="size-6 animate-spin rounded-full border-2 border-muted border-t-primary" /></div>
  }
  if (auth.status === "signed-out") return <><LoginScreen /><Toaster /></>

  const toggle = () => {
    localStorage.setItem("studyos:sidebar", collapsed ? "open" : "collapsed")
    setCollapsed(!collapsed)
  }

  return (
    <TooltipProvider delayDuration={300}>
      <div className="safe-area flex h-dvh overflow-hidden">
        <div className="hidden lg:block">
          <Sidebar collapsed={collapsed} onToggle={toggle} />
        </div>
        <AnimatePresence>
          {mobileOpen && (
            <>
              <motion.div className="fixed inset-0 z-40 bg-black/50 lg:hidden" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setMobileOpen(false)} />
              <motion.div className="fixed inset-y-0 left-0 z-50 pt-[env(safe-area-inset-top)] pb-[env(safe-area-inset-bottom)] lg:hidden" initial={{ x: -260 }} animate={{ x: 0 }} exit={{ x: -260 }} transition={{ duration: 0.2, ease: "easeOut" }}>
                <Sidebar collapsed={false} onNavigate={() => setMobileOpen(false)} />
              </motion.div>
            </>
          )}
        </AnimatePresence>
        <div className="flex min-w-0 flex-1 flex-col">
          <Topbar auth={auth} onMenu={() => setMobileOpen(true)} />
          <main key={pathname} className="page-glow flex-1 overflow-y-auto">{children}</main>
        </div>
      </div>
      <DialogHost />
      <TimerHost />
      <CommandPalette />
      <Toaster position="bottom-right" />
    </TooltipProvider>
  )
}
