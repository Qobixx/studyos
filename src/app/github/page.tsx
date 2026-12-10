"use client"

import Link from "next/link"
import { ExternalLink, GitBranch, Info, Plus } from "lucide-react"
import { Button } from "@/components/ui/button"
import { EmptyState, ModuleTag, Page, PageHeader, Skeleton } from "@/components/common"
import { TaskList, sortTasks } from "@/components/tasks/task-list"
import { useTable } from "@/lib/db/store"
import { repoName } from "@/lib/projects"
import { openDialog } from "@/lib/ui"

/** Repositories linked to projects. Link-only: there is no GitHub API connection (no token needed or stored). */
export default function GithubPage() {
  const { rows: projects, loading } = useTable("projects")
  const { rows: tasks } = useTable("tasks")
  const { rows: modules } = useTable("modules")
  const linked = projects.filter((p) => repoName(p.github_url))

  return (
    <Page className="max-w-5xl">
      <PageHeader title="GitHub" description="Mit Projekten verknüpfte Repositories, Beschreibung, Aufgaben und Dokumentation" />
      <p className="mb-4 flex gap-2 rounded-lg border bg-muted/30 p-3 text-sm text-muted-foreground">
        <Info className="mt-0.5 size-4 shrink-0" />
        Repositories werden per Link verknüpft. Eine GitHub-API-Anbindung (Commits, Issues, Pull Requests) ist noch nicht eingebaut. Dafür wäre ein persönlicher Token nötig, der nur serverseitig gespeichert werden dürfte.
      </p>
      {loading ? <Skeleton className="h-40" /> : !linked.length ? (
        <div className="surface p-8">
          <EmptyState icon={GitBranch} title="Kein Repository verknüpft" text="Trage in einem Projekt einen GitHub-Link ein (https://github.com/nutzer/repo)."
            action={<Button size="sm" onClick={() => openDialog({ kind: "project" })}><Plus /> Projekt anlegen</Button>} />
        </div>
      ) : (
        <div className="space-y-4">
          {linked.map((p) => {
            const open = sortTasks(tasks.filter((t) => t.project_id === p.id && !t.archived && t.status !== "erledigt"))
            return (
              <div key={p.id} className="surface p-5">
                <div className="flex flex-wrap items-center gap-2">
                  <a href={p.github_url!} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 font-mono font-medium text-primary hover:underline">
                    <GitBranch className="size-4" />{repoName(p.github_url)}<ExternalLink className="size-3.5" />
                  </a>
                  <ModuleTag module={modules.find((m) => m.id === p.module_id)} />
                  <Link href={`/projekte/${p.id}`} className="ml-auto text-sm text-muted-foreground hover:text-foreground">Projekt „{p.name}“ öffnen</Link>
                </div>
                {p.description && <p className="mt-2 text-sm text-muted-foreground">{p.description}</p>}
                <p className="mt-4 mb-1 text-xs font-medium text-muted-foreground">Verknüpfte offene Aufgaben ({open.length})</p>
                <TaskList tasks={open} modules={modules} empty={<p className="text-sm text-muted-foreground">Keine offenen Aufgaben.</p>} />
                <p className="mt-3 text-xs text-muted-foreground">
                  Dokumentation: {p.documentation.trim() ? <Link href={`/projekte/${p.id}`} className="text-primary hover:underline">{p.documentation.trim().split("\n")[0].replace(/^#+\s*/, "").slice(0, 80)}</Link> : "noch keine"}
                </p>
              </div>
            )
          })}
        </div>
      )}
    </Page>
  )
}
