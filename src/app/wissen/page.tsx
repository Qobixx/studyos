"use client"

import Link from "next/link"
import { useEffect, useMemo, useRef, useState } from "react"
import { useRouter, useSearchParams } from "next/navigation"
import { ArrowLeft, FileText, Library, Link2, Network, Plus, Search, ShieldCheck } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Card, EmptyState, ModuleTag, Page, PageHeader, Segmented, Skeleton } from "@/components/common"
import { KnowledgeGraph } from "@/components/knowledge/graph"
import { PageEditor } from "@/components/knowledge/page-editor"
import { PageTree, StatusBar, StatusDot } from "@/components/knowledge/page-tree"
import { useTable } from "@/lib/db/store"
import { findByTitle, snippet } from "@/lib/knowledge"
import { createPage } from "@/lib/knowledge-db"
import { KNOWLEDGE_KIND, KNOWLEDGE_STATUS } from "@/lib/meta"
import { cn } from "@/lib/utils"
import type { KnowledgePage, Module } from "@/lib/types"

type View = "seiten" | "graph"

function StatusLegend() {
  return (
    <div className="flex flex-wrap gap-x-3 gap-y-1 text-[11px] text-muted-foreground">
      {Object.entries(KNOWLEDGE_STATUS).map(([k, s]) => (
        <span key={k} className="inline-flex items-center gap-1.5"><span className="size-2 rounded-full" style={{ background: s.color }} /> {s.label}</span>
      ))}
    </div>
  )
}

function Overview({ pages, modules, linkCount }: { pages: KnowledgePage[]; modules: Module[]; linkCount: number }) {
  const safe = pages.filter((p) => p.status === "pruefungssicher" || p.status === "gut_verstanden").length
  const weak = pages.filter((p) => p.status === "nicht_gelernt" || p.status === "grundkenntnisse")
  const recent = [...pages].sort((a, b) => b.updated_at.localeCompare(a.updated_at)).slice(0, 6)
  return (
    <div className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-3">
        {[
          { icon: FileText, label: "Wissensseiten", value: pages.length },
          { icon: Link2, label: "Verknüpfungen", value: linkCount },
          { icon: ShieldCheck, label: "Gut verstanden", value: `${pages.length ? Math.round((safe / pages.length) * 100) : 0} %` },
        ].map((s) => (
          <div key={s.label} className="surface p-4">
            <s.icon className="size-4 text-muted-foreground" />
            <p className="mt-3 text-2xl font-semibold tabular-nums">{s.value}</p>
            <p className="text-xs text-muted-foreground">{s.label}</p>
          </div>
        ))}
      </div>
      <Card title="Wissensstand" icon={Library}>
        <StatusBar pages={pages} />
        <div className="mt-3"><StatusLegend /></div>
      </Card>
      <div className="grid gap-4 lg:grid-cols-2">
        <Card title="Zuletzt bearbeitet" icon={FileText}>
          <ul className="-mx-2">
            {recent.map((p) => (
              <li key={p.id}>
                <Link href={`/wissen?page=${p.id}`} className="flex items-center gap-2 rounded-md px-2 py-1.5 text-sm hover:bg-muted/40">
                  <StatusDot status={p.status} /> <span className="flex-1 truncate">{p.title}</span>
                  <ModuleTag module={modules.find((m) => m.id === p.module_id)} />
                </Link>
              </li>
            ))}
          </ul>
        </Card>
        <Card title="Noch zu lernen" icon={ShieldCheck}>
          {weak.length ? (
            <ul className="-mx-2">
              {weak.slice(0, 6).map((p) => (
                <li key={p.id}>
                  <Link href={`/wissen?page=${p.id}`} className="flex items-center gap-2 rounded-md px-2 py-1.5 text-sm hover:bg-muted/40">
                    <StatusDot status={p.status} /> <span className="flex-1 truncate">{p.title}</span>
                    <span className="text-xs text-muted-foreground">{KNOWLEDGE_STATUS[p.status].label}</span>
                  </Link>
                </li>
              ))}
            </ul>
          ) : <p className="text-sm text-muted-foreground">Alle Themen sind mindestens in Bearbeitung.</p>}
        </Card>
      </div>
    </div>
  )
}

export default function KnowledgePageRoute() {
  const params = useSearchParams()
  const router = useRouter()
  const { rows: pages, loading } = useTable("knowledge_pages")
  const { rows: links } = useTable("knowledge_links")
  const { rows: modules } = useTable("modules")
  const [query, setQuery] = useState("")
  const [graphModule, setGraphModule] = useState("")
  const view: View = params.get("view") === "graph" ? "graph" : "seiten"
  const selectedId = params.get("page")
  const selected = pages.find((p) => p.id === selectedId) ?? null

  const open = (id: string) => router.push(`/wissen?page=${id}`)
  const add = async (initial: Partial<KnowledgePage> = {}) => open((await createPage(initial)).id)

  // [[Fehlende Seite]] links point to ?create=Titel – create (or reuse) the page once, then open it.
  const creating = useRef<string | null>(null)
  const createTitle = params.get("create")
  const createModule = params.get("module")
  useEffect(() => {
    if (!createTitle || loading || creating.current === createTitle) return
    creating.current = createTitle
    const existing = findByTitle(pages, createTitle)
    ;(existing ? Promise.resolve(existing) : createPage({ title: createTitle, module_id: createModule })).then((p) => router.replace(`/wissen?page=${p.id}`))
  }, [createTitle, createModule, loading, pages, router])

  const results = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return null
    return pages
      .filter((p) => `${p.title}\n${p.content}`.toLowerCase().includes(q))
      .sort((a, b) => Number(b.title.toLowerCase().includes(q)) - Number(a.title.toLowerCase().includes(q)) || a.title.localeCompare(b.title, "de"))
  }, [pages, query])

  const groups = useMemo(() => {
    const list: { module: Module | null; pages: KnowledgePage[] }[] = modules
      .filter((m) => m.status !== "archiviert" || pages.some((p) => p.module_id === m.id))
      .map((m) => ({ module: m, pages: pages.filter((p) => p.module_id === m.id) }))
    const loose = pages.filter((p) => !p.module_id || !modules.some((m) => m.id === p.module_id))
    if (loose.length) list.push({ module: null, pages: loose })
    return list
  }, [modules, pages])

  const graphPages = graphModule ? pages.filter((p) => p.module_id === graphModule) : pages

  return (
    <Page className="max-w-[1600px]">
      <PageHeader
        title="Knowledge Base"
        description="Vernetztes Wissen aus deinem Studium – verlinke Seiten mit [[Titel]]"
        actions={
          <>
            <Segmented<View> value={view} onChange={(v) => router.push(v === "graph" ? "/wissen?view=graph" : "/wissen")}
              options={[{ value: "seiten", label: "Seiten", icon: FileText }, { value: "graph", label: "Graph", icon: Network }]} />
            <Button onClick={() => add({ module_id: selected?.module_id ?? null })}><Plus /> Neue Seite</Button>
          </>
        }
      />

      {view === "graph" ? (
        <div className="space-y-3">
          <div className="flex flex-wrap items-center gap-1.5">
            <button onClick={() => setGraphModule("")} className={cn("rounded-full border px-2.5 py-1 text-xs", !graphModule ? "border-primary/50 bg-primary/10 text-foreground" : "text-muted-foreground hover:text-foreground")}>Alle Module</button>
            {modules.filter((m) => pages.some((p) => p.module_id === m.id)).map((m) => (
              <button key={m.id} onClick={() => setGraphModule(m.id)} className={cn("inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs", graphModule === m.id ? "border-primary/50 bg-primary/10 text-foreground" : "text-muted-foreground hover:text-foreground")}>
                <span className="size-2 rounded-full" style={{ background: m.color }} /> {m.name}
              </button>
            ))}
            <div className="ml-auto hidden md:block"><StatusLegend /></div>
          </div>
          <div className="surface relative h-[70dvh] overflow-hidden">
            {loading ? <Skeleton className="h-full" /> : graphPages.length ? (
              <KnowledgeGraph pages={graphPages} links={links} modules={modules} onOpen={open} />
            ) : <div className="grid h-full place-items-center"><EmptyState icon={Network} title="Noch keine Seiten" text="Lege Wissensseiten an und verlinke sie mit [[Titel]]." /></div>}

          </div>
          <p className="text-[11px] text-muted-foreground">Ziehen zum Verschieben · Mausrad zum Zoomen · Klick öffnet die Seite · Pfeil = Link, gestrichelt = Unterseite · Rand = Wissensstatus</p>
        </div>
      ) : (
        <div className="grid gap-4 lg:grid-cols-[300px_minmax(0,1fr)]">
          <aside className={cn("space-y-3 lg:sticky lg:top-20 lg:max-h-[calc(100dvh-7rem)] lg:overflow-y-auto", selected && "hidden lg:block")}>
            <div className="relative">
              <Search className="pointer-events-none absolute top-2 left-2.5 size-4 text-muted-foreground" />
              <Input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Wissen durchsuchen…" className="pl-8" aria-label="Wissen durchsuchen" />
            </div>
            {loading ? <Skeleton className="h-64" /> : results ? (
              results.length ? (
                <ul className="space-y-1">
                  {results.map((p) => (
                    <li key={p.id}>
                      <button onClick={() => open(p.id)} className={cn("w-full rounded-lg px-3 py-2 text-left hover:bg-muted/40", p.id === selectedId && "bg-muted/60")}>
                        <span className="flex items-center gap-2 text-sm font-medium"><StatusDot status={p.status} /> <span className="truncate">{p.title}</span></span>
                        <span className="mt-0.5 line-clamp-2 text-xs text-muted-foreground">{snippet(p.content, query) || KNOWLEDGE_KIND[p.kind]}</span>
                      </button>
                    </li>
                  ))}
                </ul>
              ) : <p className="px-2 py-6 text-center text-sm text-muted-foreground">Keine Treffer.</p>
            ) : (
              <div className="space-y-4">
                {groups.map(({ module: m, pages: ps }) => (
                  <section key={m?.id ?? "none"}>
                    <div className="mb-1 flex items-center gap-2 px-1">
                      <span className="size-2 rounded-full" style={{ background: m?.color ?? "#94a3b8" }} />
                      <Link href={m ? `/module/${m.id}` : "/wissen"} className="flex-1 truncate text-xs font-medium text-muted-foreground hover:text-foreground">{m?.name ?? "Ohne Modul"}</Link>
                      <span className="text-[11px] text-muted-foreground tabular-nums">{ps.length}</span>
                      <button title="Seite anlegen" aria-label={`Seite in ${m?.name ?? "Ohne Modul"} anlegen`} onClick={() => add({ module_id: m?.id ?? null })} className="grid size-6 place-items-center rounded text-muted-foreground hover:bg-muted hover:text-foreground">
                        <Plus className="size-3.5" />
                      </button>
                    </div>
                    {ps.length ? <PageTree pages={ps} selectedId={selectedId} onOpen={open} onAddChild={(p) => add({ module_id: p.module_id, parent_id: p.id })} />
                      : <p className="px-3 text-xs text-muted-foreground">Noch keine Seiten.</p>}
                  </section>
                ))}
              </div>
            )}
          </aside>
          {selected ? (
            <div className="min-w-0">
              <Link href="/wissen" className="mb-3 inline-flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground lg:hidden"><ArrowLeft className="size-3.5" /> Alle Seiten</Link>
              <PageEditor key={selected.id} page={selected} pages={pages} modules={modules} />
            </div>
          ) : loading || createTitle ? <Skeleton className="h-96" /> : pages.length ? (
            <Overview pages={pages} modules={modules} linkCount={links.length} />
          ) : (
            <div className="surface flex min-h-[60dvh] items-center justify-center p-6">
              <EmptyState icon={Library} title="Deine Knowledge Base ist leer" text="Lege pro Modul Themen an, verschachtele Unterseiten und verbinde Wissen mit [[Titel]]."
                action={<Button size="sm" onClick={() => add()}><Plus /> Erste Seite</Button>} />
            </div>
          )}
        </div>
      )}
    </Page>
  )
}
