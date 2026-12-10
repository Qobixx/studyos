"use client"

import { Command } from "cmdk"
import { useRouter } from "next/navigation"
import { BookMarked, CalendarDays, Code2, FolderGit2, Layers, CalendarPlus, CheckSquare, FilePlus2, FileText, GraduationCap, Library, NotebookPen, Timer, Upload, type LucideIcon } from "lucide-react"
import type { ReactNode } from "react"
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog"
import { useTable } from "@/lib/db/store"
import { ALL_NAV } from "@/lib/nav"
import { closeDialog, openDialog, useDialog } from "@/lib/ui"
import { fmtDate } from "@/lib/dates"
import { createPage } from "@/lib/knowledge-db"
import { KNOWLEDGE_STATUS } from "@/lib/meta"

function Item({ icon: Icon, children, hint, value, onSelect }: { icon: LucideIcon; children: ReactNode; hint?: string; value: string; onSelect: () => void }) {
  return (
    <Command.Item
      value={value}
      onSelect={onSelect}
      className="flex h-9 cursor-pointer items-center gap-2.5 rounded-lg px-2.5 text-[13px] text-foreground/85 data-[selected=true]:bg-muted data-[selected=true]:text-foreground"
    >
      <Icon className="size-4 shrink-0 text-muted-foreground" />
      <span className="flex-1 truncate">{children}</span>
      {hint && <span className="shrink-0 text-xs text-muted-foreground">{hint}</span>}
    </Command.Item>
  )
}

const group = "px-1 [&_[cmdk-group-heading]]:px-2.5 [&_[cmdk-group-heading]]:pt-3 [&_[cmdk-group-heading]]:pb-1 [&_[cmdk-group-heading]]:text-[11px] [&_[cmdk-group-heading]]:text-muted-foreground"

export function CommandPalette() {
  const open = useDialog()?.kind === "palette"
  const router = useRouter()
  const { rows: modules } = useTable("modules")
  const { rows: tasks } = useTable("tasks")
  const { rows: notes } = useTable("notes")
  const { rows: docs } = useTable("documents")
  const { rows: events } = useTable("events")
  const { rows: exams } = useTable("exams")
  const { rows: pages } = useTable("knowledge_pages")
  const { rows: cards } = useTable("flashcards")
  const { rows: projects } = useTable("projects")
  const { rows: snippets } = useTable("code_snippets")
  const mod = (id: string | null) => modules.find((m) => m.id === id)?.name

  const go = (href: string) => {
    closeDialog()
    router.push(href)
  }
  const act = (fn: () => void) => () => fn()

  return (
    <Dialog open={open} onOpenChange={(o) => (o ? openDialog({ kind: "palette" }) : closeDialog())}>
      <DialogContent showCloseButton={false} className="top-[18%] translate-y-0 overflow-hidden p-0 sm:max-w-xl">
        <DialogTitle className="sr-only">Command Palette</DialogTitle>
        <Command loop className="flex flex-col">
          <Command.Input autoFocus placeholder="Suche in Modulen, Aufgaben, Wissen, Notizen, Dateien…" className="h-12 border-b bg-transparent px-4 text-sm outline-none placeholder:text-muted-foreground" />
          <Command.List className="max-h-[420px] overflow-y-auto pb-2">
            <Command.Empty className="py-10 text-center text-sm text-muted-foreground">Keine Treffer.</Command.Empty>
            <Command.Group heading="Aktionen" className={group}>
              <Item icon={CheckSquare} value="neue aufgabe" onSelect={act(() => openDialog({ kind: "task" }))}>Neue Aufgabe</Item>
              <Item icon={GraduationCap} value="neues modul" onSelect={act(() => openDialog({ kind: "module" }))}>Neues Modul</Item>
              <Item icon={NotebookPen} value="neue notiz" onSelect={act(() => openDialog({ kind: "note" }))}>Neue Notiz</Item>
              <Item icon={FilePlus2} value="neue wissensseite knowledge" onSelect={async () => go(`/wissen?page=${(await createPage()).id}`)}>Neue Wissensseite</Item>
              <Item icon={Layers} value="neue karteikarte" onSelect={act(() => openDialog({ kind: "card" }))}>Neue Karteikarte</Item>
              <Item icon={FolderGit2} value="neues projekt" onSelect={act(() => openDialog({ kind: "project" }))}>Neues Projekt</Item>
              <Item icon={Code2} value="neues snippet code" onSelect={act(() => openDialog({ kind: "snippet" }))}>Neues Snippet</Item>
              <Item icon={CalendarPlus} value="neuer termin" onSelect={act(() => openDialog({ kind: "event" }))}>Neuer Termin</Item>
              <Item icon={Upload} value="datei hochladen" onSelect={act(() => openDialog({ kind: "upload" }))}>Datei hochladen</Item>
              <Item icon={Timer} value="lernsession starten pomodoro" onSelect={() => go("/pomodoro")}>Lernsession starten</Item>
              <Item icon={CalendarDays} value="zum kalender wechseln" onSelect={() => go("/kalender")}>Zum Kalender wechseln</Item>
            </Command.Group>
            <Command.Group heading="Navigation" className={group}>
              {ALL_NAV.map((n) => (
                <Item key={n.href} icon={n.icon} value={`gehe zu ${n.label}`} onSelect={() => go(n.href)}>{n.label}</Item>
              ))}
            </Command.Group>
            {modules.length > 0 && (
              <Command.Group heading="Module" className={group}>
                {modules.map((m) => <Item key={m.id} icon={GraduationCap} value={`modul ${m.name} ${m.code} ${m.lecturer}`} hint={m.code} onSelect={() => go(`/module/${m.id}`)}>{m.name}</Item>)}
              </Command.Group>
            )}
            {tasks.length > 0 && (
              <Command.Group heading="Aufgaben" className={group}>
                {tasks.filter((t) => !t.archived).map((t) => <Item key={t.id} icon={CheckSquare} value={`aufgabe ${t.title} ${t.description} ${mod(t.module_id) ?? ""}`} hint={mod(t.module_id)} onSelect={() => go(`/aufgaben?task=${t.id}`)}>{t.title}</Item>)}
              </Command.Group>
            )}
            {pages.length > 0 && (
              <Command.Group heading="Wissensseiten" className={group}>
                {pages.map((p) => <Item key={p.id} icon={Library} value={`wissen ${p.title} ${p.content.slice(0, 4000)}`} hint={KNOWLEDGE_STATUS[p.status].label} onSelect={() => go(`/wissen?page=${p.id}`)}>{p.title}</Item>)}
              </Command.Group>
            )}
            {notes.length > 0 && (
              <Command.Group heading="Notizen" className={group}>
                {notes.map((n) => <Item key={n.id} icon={NotebookPen} value={`notiz ${n.title} ${n.tags.join(" ")} ${n.content.slice(0, 2000)}`} hint={mod(n.module_id)} onSelect={() => go(`/notizen?note=${n.id}`)}>{n.title}</Item>)}
              </Command.Group>
            )}
            {projects.length > 0 && (
              <Command.Group heading="Projekte" className={group}>
                {projects.map((p) => <Item key={p.id} icon={FolderGit2} value={`projekt ${p.name} ${p.description} ${p.team.join(" ")}`} hint={mod(p.module_id)} onSelect={() => go(`/projekte/${p.id}`)}>{p.name}</Item>)}
              </Command.Group>
            )}
            {snippets.length > 0 && (
              <Command.Group heading="Code-Snippets" className={group}>
                {snippets.map((s) => <Item key={s.id} icon={Code2} value={`snippet ${s.title} ${s.language} ${s.tags.join(" ")} ${s.description} ${s.code.slice(0, 1000)}`} hint={s.language} onSelect={act(() => openDialog({ kind: "snippet", initial: s }))}>{s.title}</Item>)}
              </Command.Group>
            )}
            {cards.length > 0 && (
              <Command.Group heading="Karteikarten" className={group}>
                {cards.map((c) => <Item key={c.id} icon={Layers} value={`karte ${c.front.slice(0, 300)} ${c.back.slice(0, 300)} ${c.topic}`} hint={mod(c.module_id)} onSelect={act(() => openDialog({ kind: "card", initial: c }))}>{c.front.replace(/[#*`{}]/g, "").slice(0, 80)}</Item>)}
              </Command.Group>
            )}
            {docs.length > 0 && (
              <Command.Group heading="Dateien" className={group}>
                {docs.map((d) => <Item key={d.id} icon={FileText} value={`datei ${d.name} ${mod(d.module_id) ?? ""}`} hint={mod(d.module_id) ?? "Inbox"} onSelect={() => go(`/dateien?file=${d.id}`)}>{d.name}</Item>)}
              </Command.Group>
            )}
            {exams.length > 0 && (
              <Command.Group heading="Prüfungen" className={group}>
                {exams.map((e) => <Item key={e.id} icon={BookMarked} value={`prüfung ${e.title} ${e.topics}`} hint={fmtDate(e.date)} onSelect={() => go("/pruefungen")}>{e.title}</Item>)}
              </Command.Group>
            )}
            {events.length > 0 && (
              <Command.Group heading="Termine" className={group}>
                {events.map((e) => <Item key={e.id} icon={CalendarDays} value={`termin ${e.title} ${e.location}`} hint={e.recurrence === "weekly" ? "wöchentlich" : fmtDate(e.start_at)} onSelect={() => go("/kalender")}>{e.title}</Item>)}
              </Command.Group>
            )}
          </Command.List>
          <div className="flex items-center gap-3 border-t px-4 py-2 text-[11px] text-muted-foreground">
            <span><span className="kbd">↑↓</span> navigieren</span>
            <span><span className="kbd">↵</span> öffnen</span>
            <span><span className="kbd">esc</span> schließen</span>
          </div>
        </Command>
      </DialogContent>
    </Dialog>
  )
}
