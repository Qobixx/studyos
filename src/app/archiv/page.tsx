"use client"

import Link from "next/link"
import { Archive, ArchiveRestore, CalendarRange, CheckSquare, FolderGit2, GraduationCap } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Card, EmptyState, ModuleIcon, ModuleTag, Page, PageHeader } from "@/components/common"
import { fmtDate } from "@/lib/dates"
import { updateRow, useTable } from "@/lib/db/store"
import { fmtGrade } from "@/lib/semester"

/** Archived items are only flagged, never deleted: everything stays readable and can be restored. */
export default function ArchivePage() {
  const { rows: semesters } = useTable("semesters")
  const { rows: modules } = useTable("modules")
  const { rows: tasks } = useTable("tasks")
  const { rows: projects } = useTable("projects")
  const sems = semesters.filter((s) => s.archived).sort((a, b) => b.start_date.localeCompare(a.start_date))
  const mods = modules.filter((m) => m.status === "archiviert")
  const archivedTasks = tasks.filter((t) => t.archived).sort((a, b) => b.updated_at.localeCompare(a.updated_at))
  const doneProjects = projects.filter((p) => p.status === "abgeschlossen")
  const empty = !sems.length && !mods.length && !archivedTasks.length && !doneProjects.length

  return (
    <Page className="max-w-5xl">
      <PageHeader title="Archiv" description="Archivierte Semester, Module, Aufgaben und abgeschlossene Projekte. Nichts davon wird gelöscht." />
      {empty ? (
        <div className="surface p-8"><EmptyState icon={Archive} title="Das Archiv ist leer" text="Archiviere abgeschlossene Semester unter Semesterplanung. Alle Unterlagen bleiben erhalten." /></div>
      ) : (
        <div className="space-y-4">
          {sems.length > 0 && (
            <Card title="Semester" icon={CalendarRange}>
              <ul className="divide-y divide-border/50">
                {sems.map((s) => (
                  <li key={s.id} className="flex items-center gap-3 py-2">
                    <Link href={`/semester/${s.id}`} className="flex-1 text-sm font-medium hover:underline">{s.name}</Link>
                    <span className="text-xs text-muted-foreground">{modules.filter((m) => m.semester_id === s.id).length} Module</span>
                    <Button size="sm" variant="ghost" onClick={() => updateRow("semesters", s.id, { archived: false })}><ArchiveRestore /> Wiederherstellen</Button>
                  </li>
                ))}
              </ul>
            </Card>
          )}
          {mods.length > 0 && (
            <Card title="Module" icon={GraduationCap}>
              <ul className="divide-y divide-border/50">
                {mods.map((m) => (
                  <li key={m.id} className="flex items-center gap-3 py-2">
                    <ModuleIcon module={m} size="sm" />
                    <Link href={`/module/${m.id}`} className="flex-1 text-sm font-medium hover:underline">{m.name}</Link>
                    <span className="text-xs text-muted-foreground">{m.ects} ECTS · Note {fmtGrade(m.grade ?? null)}</span>
                    <Button size="sm" variant="ghost" onClick={() => updateRow("modules", m.id, { status: "abgeschlossen" })}><ArchiveRestore /> Wiederherstellen</Button>
                  </li>
                ))}
              </ul>
            </Card>
          )}
          {doneProjects.length > 0 && (
            <Card title="Abgeschlossene Projekte" icon={FolderGit2}>
              <ul className="divide-y divide-border/50">
                {doneProjects.map((p) => (
                  <li key={p.id} className="flex items-center gap-3 py-2">
                    <Link href={`/projekte/${p.id}`} className="flex-1 text-sm font-medium hover:underline">{p.name}</Link>
                    <ModuleTag module={modules.find((m) => m.id === p.module_id)} />
                  </li>
                ))}
              </ul>
            </Card>
          )}
          {archivedTasks.length > 0 && (
            <Card title={`Aufgaben (${archivedTasks.length})`} icon={CheckSquare}>
              <ul className="divide-y divide-border/50">
                {archivedTasks.slice(0, 100).map((t) => (
                  <li key={t.id} className="flex items-center gap-3 py-2 text-sm">
                    <span className="flex-1 truncate">{t.title}</span>
                    <ModuleTag module={modules.find((m) => m.id === t.module_id)} />
                    {t.completed_at && <span className="text-xs text-muted-foreground">erledigt {fmtDate(t.completed_at)}</span>}
                    <Button size="sm" variant="ghost" onClick={() => updateRow("tasks", t.id, { archived: false })}><ArchiveRestore /> Wiederherstellen</Button>
                  </li>
                ))}
              </ul>
            </Card>
          )}
        </div>
      )}
    </Page>
  )
}
