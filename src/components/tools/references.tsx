"use client"

import Link from "next/link"
import { Plus, Sigma } from "lucide-react"
import { Button } from "@/components/ui/button"
import { EmptyState, ModuleTag } from "@/components/common"
import { CodeBlock } from "@/components/code"
import { Markdown } from "@/components/markdown"
import { useTable } from "@/lib/db/store"
import { createPage } from "@/lib/knowledge-db"
import { openDialog } from "@/lib/ui"
import { useRouter } from "next/navigation"

// Static reference content written for StudyOS (not user data).
const GIT: [string, [string, string][]][] = [
  ["Einrichten", [["git init", "Neues Repository im aktuellen Ordner"], ["git clone <url>", "Repository herunterladen"], ["git config --global user.name \"Name\"", "Namen für Commits setzen"]]],
  ["Alltag", [["git status", "Geänderte und neue Dateien anzeigen"], ["git add -p", "Änderungen stückweise vormerken"], ["git commit -m \"Nachricht\"", "Vorgemerkte Änderungen speichern"], ["git pull --rebase", "Neueste Änderungen holen, eigene Commits obendrauf"], ["git push", "Commits hochladen"]]],
  ["Branches", [["git switch -c feature/x", "Neuen Branch anlegen und wechseln"], ["git switch main", "Zu main wechseln"], ["git merge feature/x", "Branch in den aktuellen mergen"], ["git branch -d feature/x", "Gemergten Branch löschen"]]],
  ["Ansehen", [["git log --oneline --graph", "Kompakter Verlauf mit Branches"], ["git diff", "Nicht vorgemerkte Änderungen"], ["git diff --staged", "Vorgemerkte Änderungen"], ["git blame <datei>", "Wer hat welche Zeile geändert?"]]],
  ["Rückgängig", [["git restore <datei>", "Lokale Änderungen einer Datei verwerfen"], ["git restore --staged <datei>", "Aus dem Vormerken nehmen"], ["git commit --amend", "Letzten Commit ändern (nur vor dem Push)"], ["git revert <commit>", "Commit durch Gegen-Commit rückgängig machen"], ["git stash / git stash pop", "Änderungen kurz beiseitelegen"]]],
]

export function GitCheatsheet() {
  return (
    <div className="grid gap-4 md:grid-cols-2">
      {GIT.map(([title, cmds]) => (
        <div key={title}>
          <p className="mb-2 text-sm font-medium">{title}</p>
          <ul className="space-y-1.5">
            {cmds.map(([cmd, what]) => (
              <li key={cmd} className="text-sm">
                <code className="rounded bg-muted px-1.5 py-0.5 font-mono text-[12.5px] [overflow-wrap:anywhere]">{cmd}</code>
                <span className="ml-2 text-muted-foreground">{what}</span>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </div>
  )
}

/** SQL notes = the user's SQL snippets. */
export function SqlNotes() {
  const { rows } = useTable("code_snippets")
  const { rows: modules } = useTable("modules")
  const sql = rows.filter((s) => s.language === "sql")
  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between gap-2">
        <p className="text-sm text-muted-foreground">Deine SQL-Abfragen (gespeichert als Snippets mit Sprache SQL).</p>
        <Button size="sm" variant="outline" onClick={() => openDialog({ kind: "snippet", initial: { language: "sql" } })}><Plus /> SQL-Notiz</Button>
      </div>
      {sql.map((s) => (
        <div key={s.id} className="rounded-lg border p-3">
          <div className="mb-2 flex items-center gap-2">
            <button className="font-medium hover:underline" onClick={() => openDialog({ kind: "snippet", initial: s })}>{s.title}</button>
            <ModuleTag module={modules.find((m) => m.id === s.module_id)} />
          </div>
          {s.description && <p className="mb-2 text-sm text-muted-foreground">{s.description}</p>}
          <CodeBlock code={s.code} language="sql" />
        </div>
      ))}
      {!sql.length && <p className="text-sm text-muted-foreground">Noch keine SQL-Notizen.</p>}
    </div>
  )
}

/** Formula collection = knowledge pages of kind "formel". */
export function Formulas() {
  const router = useRouter()
  const { rows: pages } = useTable("knowledge_pages")
  const { rows: modules } = useTable("modules")
  const list = pages.filter((p) => p.kind === "formel").sort((a, b) => a.title.localeCompare(b.title))
  const add = async () => router.push(`/wissen?page=${(await createPage({ title: "Neue Formel", kind: "formel" })).id}`)
  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between gap-2">
        <p className="text-sm text-muted-foreground">Wissensseiten vom Typ „Formel“ – bearbeiten in der Knowledge Base.</p>
        <Button size="sm" variant="outline" onClick={() => void add()}><Plus /> Formel</Button>
      </div>
      {list.length ? (
        <div className="grid gap-3 md:grid-cols-2">
          {list.map((p) => (
            <Link key={p.id} href={`/wissen?page=${p.id}`} className="surface surface-hover block p-4">
              <div className="mb-2 flex items-center gap-2"><p className="font-medium">{p.title}</p><ModuleTag module={modules.find((m) => m.id === p.module_id)} /></div>
              <Markdown className="text-sm">{p.content}</Markdown>
            </Link>
          ))}
        </div>
      ) : <EmptyState icon={Sigma} title="Noch keine Formeln" />}
    </div>
  )
}
