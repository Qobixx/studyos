"use client"

import { useState } from "react"
import { ChevronRight, Plus } from "lucide-react"
import { buildTree, type TreeNode } from "@/lib/knowledge"
import { KNOWLEDGE_STATUS } from "@/lib/meta"
import { cn } from "@/lib/utils"
import type { KnowledgePage, KnowledgeStatus } from "@/lib/types"

export function StatusDot({ status, className }: { status: KnowledgePage["status"]; className?: string }) {
  const s = KNOWLEDGE_STATUS[status]
  return <span title={s.label} className={cn("inline-block size-2 shrink-0 rounded-full", className)} style={{ background: s.color }} />
}

export function StatusBar({ pages }: { pages: Pick<KnowledgePage, "status">[] }) {
  const total = pages.length || 1
  return (
    <div className="flex h-2 w-full overflow-hidden rounded-full bg-muted" role="img" aria-label="Verteilung des Wissensstatus">
      {(Object.keys(KNOWLEDGE_STATUS) as KnowledgeStatus[]).map((s) => {
        const n = pages.filter((p) => p.status === s).length
        return n ? <div key={s} title={`${KNOWLEDGE_STATUS[s].label}: ${n}`} style={{ width: `${(n / total) * 100}%`, background: KNOWLEDGE_STATUS[s].color }} /> : null
      })}
    </div>
  )
}

function Row({ node, depth, selectedId, onOpen, onAddChild, collapsed, toggle }: {
  node: TreeNode
  depth: number
  selectedId: string | null
  onOpen: (id: string) => void
  onAddChild: (parent: KnowledgePage) => void
  collapsed: Set<string>
  toggle: (id: string) => void
}) {
  const { page, children } = node
  const open = !collapsed.has(page.id)
  return (
    <li>
      <div
        className={cn("group flex h-8 items-center gap-1 rounded-md pr-1 text-[13px] text-foreground/80 hover:bg-muted/50", page.id === selectedId && "bg-muted text-foreground")}
        style={{ paddingLeft: 4 + depth * 14 }}
      >
        <button type="button" aria-label={open ? "Zuklappen" : "Aufklappen"} onClick={() => toggle(page.id)}
          className={cn("grid size-5 shrink-0 place-items-center rounded text-muted-foreground hover:text-foreground", !children.length && "invisible")}>
          <ChevronRight className={cn("size-3.5 transition-transform", open && "rotate-90")} />
        </button>
        <button type="button" onClick={() => onOpen(page.id)} className="flex min-w-0 flex-1 items-center gap-2 text-left">
          <StatusDot status={page.status} />
          <span className="truncate">{page.title || "Ohne Titel"}</span>
        </button>
        <button type="button" title="Unterseite anlegen" aria-label={`Unterseite zu ${page.title} anlegen`} onClick={() => onAddChild(page)}
          className="grid size-6 shrink-0 place-items-center rounded text-muted-foreground opacity-0 hover:bg-muted hover:text-foreground focus-visible:opacity-100 group-hover:opacity-100">
          <Plus className="size-3.5" />
        </button>
      </div>
      {open && children.length > 0 && (
        <ul>
          {children.map((c) => <Row key={c.page.id} node={c} depth={depth + 1} selectedId={selectedId} onOpen={onOpen} onAddChild={onAddChild} collapsed={collapsed} toggle={toggle} />)}
        </ul>
      )}
    </li>
  )
}

/** Collapsible topic tree (parent/child pages). */
export function PageTree({ pages, selectedId, onOpen, onAddChild }: {
  pages: KnowledgePage[]
  selectedId: string | null
  onOpen: (id: string) => void
  onAddChild: (parent: KnowledgePage) => void
}) {
  const [collapsed, setCollapsed] = useState<Set<string>>(new Set())
  const toggle = (id: string) => setCollapsed((s) => { const n = new Set(s); if (n.has(id)) n.delete(id); else n.add(id); return n })
  return (
    <ul>
      {buildTree(pages).map((n) => <Row key={n.page.id} node={n} depth={0} selectedId={selectedId} onOpen={onOpen} onAddChild={onAddChild} collapsed={collapsed} toggle={toggle} />)}
    </ul>
  )
}
