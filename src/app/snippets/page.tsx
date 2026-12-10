"use client"

import { useState } from "react"
import { Code2, Pencil, Plus, Search } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { EmptyState, ModuleSelect, ModuleTag, NativeSelect, Page, PageHeader, Skeleton } from "@/components/common"
import { CodeBlock } from "@/components/code"
import { useTable } from "@/lib/db/store"
import { LANGUAGES } from "@/lib/highlight"
import { openDialog } from "@/lib/ui"

export default function SnippetsPage() {
  const { rows: snippets, loading } = useTable("code_snippets")
  const { rows: modules } = useTable("modules")
  const [query, setQuery] = useState("")
  const [lang, setLang] = useState("")
  const [moduleId, setModuleId] = useState<string | null>(null)
  const q = query.toLowerCase()
  const shown = snippets
    .filter((s) => (!lang || s.language === lang) && (!moduleId || s.module_id === moduleId))
    .filter((s) => !q || `${s.title} ${s.description} ${s.code} ${s.tags.join(" ")}`.toLowerCase().includes(q))
    .sort((a, b) => b.updated_at.localeCompare(a.updated_at))
  const used = [...new Set(snippets.map((s) => s.language))]

  return (
    <Page className="max-w-5xl">
      <PageHeader title="Code Snippets" description="Eigene Code-Bausteine mit Syntax-Highlighting, durchsuchbar nach Titel, Code und Tags"
        actions={<Button onClick={() => openDialog({ kind: "snippet", initial: { module_id: moduleId } })}><Plus /> Neues Snippet</Button>} />
      <div className="mb-4 flex flex-wrap gap-2">
        <div className="relative min-w-56 flex-1">
          <Search className="pointer-events-none absolute top-2 left-2.5 size-4 text-muted-foreground" />
          <Input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Snippets durchsuchen…" className="pl-8" aria-label="Snippets durchsuchen" />
        </div>
        <div className="w-40">
          <NativeSelect value={lang} onChange={(e) => setLang(e.target.value)} aria-label="Sprache">
            <option value="">Alle Sprachen</option>
            {used.map((l) => <option key={l} value={l}>{LANGUAGES[l] ?? l}</option>)}
          </NativeSelect>
        </div>
        <div className="w-44"><ModuleSelect value={moduleId} onChange={setModuleId} modules={modules} emptyLabel="Alle Module" /></div>
      </div>
      {loading ? <Skeleton className="h-48" /> : !snippets.length ? (
        <div className="surface p-8">
          <EmptyState icon={Code2} title="Noch keine Snippets" text="Speichere Code, den du immer wieder brauchst: Java, Python, SQL, C, HTML, CSS …"
            action={<Button size="sm" onClick={() => openDialog({ kind: "snippet" })}><Plus /> Erstes Snippet</Button>} />
        </div>
      ) : (
        <div className="space-y-3">
          {shown.map((s) => (
            <div key={s.id} className="surface p-4">
              <div className="mb-2 flex flex-wrap items-center gap-2">
                <p className="font-medium">{s.title}</p>
                <span className="rounded bg-muted px-1.5 py-0.5 font-mono text-[11px] text-muted-foreground">{LANGUAGES[s.language] ?? s.language}</span>
                <ModuleTag module={modules.find((m) => m.id === s.module_id)} />
                {s.tags.map((t) => <span key={t} className="text-xs text-muted-foreground">#{t}</span>)}
                <Button size="icon" variant="ghost" className="ml-auto size-7" aria-label={`${s.title} bearbeiten`} onClick={() => openDialog({ kind: "snippet", initial: s })}><Pencil className="size-3.5" /></Button>
              </div>
              {s.description && <p className="mb-2 text-sm text-muted-foreground">{s.description}</p>}
              <CodeBlock code={s.code} language={s.language} className="[&_pre]:max-h-80" />
            </div>
          ))}
          {!shown.length && <p className="py-8 text-center text-sm text-muted-foreground">Keine Treffer.</p>}
        </div>
      )}
    </Page>
  )
}
