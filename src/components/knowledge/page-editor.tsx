"use client"

import Link from "next/link"
import { useEffect, useRef, useState } from "react"
import { useRouter } from "next/navigation"
import { ArrowDownLeft, ArrowUpRight, Check, Download, FileText, Loader2, Plus } from "lucide-react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { DeleteButton, ModuleSelect, NativeSelect } from "@/components/common"
import { MarkdownEditor } from "@/components/markdown-editor"
import { StatusDot } from "./page-tree"
import { useTable } from "@/lib/db/store"
import { isAncestor } from "@/lib/knowledge"
import { createPage, deletePage, renameReferences, savePage } from "@/lib/knowledge-db"
import { KNOWLEDGE_KIND, KNOWLEDGE_STATUS } from "@/lib/meta"
import type { KnowledgeKind, KnowledgePage, KnowledgeStatus, Module } from "@/lib/types"

type Draft = Pick<KnowledgePage, "title" | "content" | "module_id" | "parent_id" | "kind" | "status">
const pick = ({ title, content, module_id, parent_id, kind, status }: KnowledgePage): Draft => ({ title, content, module_id, parent_id, kind, status })

function PageList({ title, icon: Icon, pages, empty }: { title: string; icon: typeof FileText; pages: KnowledgePage[]; empty: string }) {
  return (
    <div className="min-w-0">
      <p className="mb-2 flex items-center gap-1.5 text-xs font-medium text-muted-foreground"><Icon className="size-3.5" /> {title} <span className="tabular-nums">({pages.length})</span></p>
      {pages.length ? (
        <ul className="space-y-0.5">
          {pages.map((p) => (
            <li key={p.id}>
              <Link href={`/wissen?page=${p.id}`} className="flex items-center gap-2 rounded-md px-2 py-1 text-[13px] hover:bg-muted/50">
                <StatusDot status={p.status} /> <span className="truncate">{p.title}</span>
              </Link>
            </li>
          ))}
        </ul>
      ) : <p className="px-2 text-xs text-muted-foreground">{empty}</p>}
    </div>
  )
}

export function PageEditor({ page, pages, modules }: { page: KnowledgePage; pages: KnowledgePage[]; modules: Module[] }) {
  const router = useRouter()
  const { rows: links } = useTable("knowledge_links")
  const [draft, setDraft] = useState<Draft>(() => pick(page))
  const [saving, setSaving] = useState<"idle" | "saving" | "saved">("idle")
  const saved = useRef<KnowledgePage>(page)
  const pending = useRef<Draft | null>(null)
  const titleAtFocus = useRef(page.title)
  const deleted = useRef(false)

  // Debounced autosave; pending edits are flushed when the editor closes.
  const save = async (d: Draft) => {
    pending.current = null
    const prev = saved.current
    saved.current = { ...prev, ...d }
    await savePage(prev, d).catch(() => undefined)
  }
  const edit = (patch: Partial<Draft>) => {
    setDraft((d) => ({ ...d, ...patch }))
    setSaving("saving")
  }
  useEffect(() => {
    if (saving !== "saving") return
    pending.current = draft
    const t = setTimeout(async () => { await save(draft); setSaving("saved") }, 600)
    return () => clearTimeout(t)
  }, [draft]) // eslint-disable-line react-hooks/exhaustive-deps -- only react to local edits
  useEffect(() => () => {
    if (deleted.current) return
    if (pending.current) void save(pending.current)
    void renameReferences(page.id, titleAtFocus.current, saved.current.title)
  }, []) // eslint-disable-line react-hooks/exhaustive-deps -- unmount only

  const commitTitle = async () => {
    if (pending.current) await save(pending.current)
    const ok = await renameReferences(page.id, titleAtFocus.current, draft.title)
    if (!ok) toast.warning("Eine andere Seite heißt bereits so", { description: "Links [[…]] auf diesen Titel sind dadurch mehrdeutig." })
    titleAtFocus.current = draft.title
  }

  const parents = pages.filter((p) => p.module_id === draft.module_id && !isAncestor(pages, page.id, p.id))
  const children = pages.filter((p) => p.parent_id === page.id)
  const backlinks = links.filter((l) => l.target_id === page.id).map((l) => pages.find((p) => p.id === l.source_id)).filter((p): p is KnowledgePage => !!p)
  const outgoing = links.filter((l) => l.source_id === page.id).map((l) => pages.find((p) => p.id === l.target_id)).filter((p): p is KnowledgePage => !!p)
  const parent = pages.find((p) => p.id === draft.parent_id)

  const exportMd = () => {
    const a = document.createElement("a")
    a.href = URL.createObjectURL(new Blob([`# ${draft.title}\n\n${draft.content}`], { type: "text/markdown" }))
    a.download = `${draft.title.replace(/[^\wäöüÄÖÜß\- ]+/g, "_") || "seite"}.md`
    a.click()
    URL.revokeObjectURL(a.href)
  }

  return (
    <div className="space-y-4">
      <div className="surface flex min-h-[70dvh] min-w-0 flex-col">
        <div className="border-b px-4 pt-3 pb-2">
          {parent && (
            <Link href={`/wissen?page=${parent.id}`} className="text-xs text-muted-foreground hover:text-foreground">{parent.title} /</Link>
          )}
          <div className="flex flex-wrap items-center gap-2">
            <Input value={draft.title} aria-label="Titel"
              onFocus={() => { titleAtFocus.current = draft.title }}
              onChange={(e) => edit({ title: e.target.value })}
              onBlur={commitTitle}
              onKeyDown={(e) => e.key === "Enter" && e.currentTarget.blur()}
              className="h-9 min-w-48 flex-1 border-transparent bg-transparent px-0 text-lg font-semibold shadow-none focus-visible:ring-0 dark:bg-transparent" />
            <span className="flex items-center gap-1 text-xs text-muted-foreground" aria-live="polite">
              {saving === "saving" ? <><Loader2 className="size-3 animate-spin" /> Speichert…</> : saving === "saved" ? <><Check className="size-3" /> Gespeichert</> : null}
            </span>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2 border-b px-4 py-2">
          <div className="w-44"><ModuleSelect value={draft.module_id} onChange={(module_id) => edit({ module_id, parent_id: null })} modules={modules} /></div>
          <NativeSelect aria-label="Übergeordnete Seite" value={draft.parent_id ?? ""} onChange={(e) => edit({ parent_id: e.target.value || null })} className="w-44">
            <option value="">Oberste Ebene</option>
            {parents.map((p) => <option key={p.id} value={p.id}>{p.title}</option>)}
          </NativeSelect>
          <NativeSelect aria-label="Art" value={draft.kind} onChange={(e) => edit({ kind: e.target.value as KnowledgeKind })} className="w-44">
            {Object.entries(KNOWLEDGE_KIND).map(([k, l]) => <option key={k} value={k}>{l}</option>)}
          </NativeSelect>
          <div className="relative">
            <StatusDot status={draft.status} className="pointer-events-none absolute top-1/2 left-2.5 -translate-y-1/2" />
            <NativeSelect aria-label="Wissensstatus" value={draft.status} onChange={(e) => edit({ status: e.target.value as KnowledgeStatus })} className="w-44 pl-6">
              {Object.entries(KNOWLEDGE_STATUS).map(([k, s]) => <option key={k} value={k}>{s.label}</option>)}
            </NativeSelect>
          </div>
          <div className="ml-auto flex items-center">
            <Button variant="ghost" size="sm" onClick={exportMd}><Download /> Export</Button>
            <DeleteButton text="Die Seite wird gelöscht. Unterseiten wandern auf die oberste Ebene." onConfirm={async () => {
              pending.current = null
              deleted.current = true
              await deletePage(page.id)
              router.replace("/wissen")
            }} />
          </div>
        </div>
        <MarkdownEditor value={draft.content} onChange={(content) => edit({ content })} moduleId={draft.module_id} />
      </div>
      <div className="surface grid gap-5 p-4 sm:grid-cols-3">
        <div className="min-w-0">
          <PageList title="Unterseiten" icon={FileText} pages={children} empty="Keine Unterseiten." />
          <Button size="xs" variant="ghost" className="mt-1" onClick={async () => {
            const p = await createPage({ module_id: draft.module_id, parent_id: page.id })
            router.push(`/wissen?page=${p.id}`)
          }}><Plus /> Unterseite</Button>
        </div>
        <PageList title="Verlinkt von" icon={ArrowDownLeft} pages={backlinks} empty="Noch keine Seite verweist hierher." />
        <PageList title="Verweist auf" icon={ArrowUpRight} pages={outgoing} empty="Tippe [[ im Editor, um zu verlinken." />
      </div>
    </div>
  )
}
