// Knowledge base logic: [[internal links]], link sync, tree building. Pure functions are tested in knowledge.test.ts.

import type { KnowledgeLink, KnowledgePage } from "./types"

const LINK = /\[\[([^\[\]|]+?)(?:\|([^\[\]]+?))?\]\]/g
// Code spans and fenced blocks are left alone, so `[[x]]` in code stays literal.
const CODE = /(```[\s\S]*?```|`[^`\n]*`)/

const norm = (s: string) => s.trim().toLowerCase()

/** Unique link targets (titles) referenced as [[Titel]] or [[Titel|Anzeigetext]], outside of code. */
export function parseLinks(content: string): string[] {
  const out = new Map<string, string>()
  content.split(CODE).forEach((part, i) => {
    if (i % 2) return
    for (const m of part.matchAll(LINK)) if (!out.has(norm(m[1]))) out.set(norm(m[1]), m[1].trim())
  })
  return [...out.values()]
}

export function findByTitle(pages: Pick<KnowledgePage, "id" | "title">[], title: string) {
  const t = norm(title)
  return pages.find((p) => norm(p.title) === t)
}

/** Turns [[links]] into Markdown links: existing pages open, missing ones offer to be created. */
export function linkify(content: string, pages: Pick<KnowledgePage, "id" | "title">[], moduleId?: string | null): string {
  const mod = moduleId ? `&module=${moduleId}` : ""
  return content
    .split(CODE)
    .map((part, i) =>
      i % 2
        ? part
        : part.replace(LINK, (_, title: string, alias?: string) => {
            const label = (alias ?? title).trim().replace(/[[\]]/g, "")
            const page = findByTitle(pages, title)
            return page ? `[${label}](/wissen?page=${page.id})` : `[${label} ＋](/wissen?create=${encodeURIComponent(title.trim())}${mod})`
          }),
    )
    .join("")
}

/** Rewrites [[Alt]] / [[Alt|x]] to the new title (used when a page is renamed). */
export function renameLinks(content: string, from: string, to: string): string {
  const f = norm(from)
  return content
    .split(CODE)
    .map((part, i) => (i % 2 ? part : part.replace(LINK, (all, title: string, alias?: string) => (norm(title) === f ? `[[${to}${alias ? `|${alias}` : ""}]]` : all))))
    .join("")
}

/** Which link rows to add/remove so knowledge_links matches the page's content. */
export function diffLinks(sourceId: string, content: string, pages: KnowledgePage[], links: KnowledgeLink[]) {
  const want = new Set(
    parseLinks(content)
      .map((t) => findByTitle(pages, t)?.id)
      .filter((id): id is string => !!id && id !== sourceId),
  )
  const have = links.filter((l) => l.source_id === sourceId)
  return {
    add: [...want].filter((id) => !have.some((l) => l.target_id === id)),
    remove: have.filter((l) => !want.has(l.target_id)),
  }
}

export interface TreeNode {
  page: KnowledgePage
  children: TreeNode[]
}

/** Builds the topic tree. Pages whose parent is missing (or would create a cycle) become roots. */
export function buildTree(pages: KnowledgePage[]): TreeNode[] {
  const byId = new Map(pages.map((p) => [p.id, { page: p, children: [] as TreeNode[] }]))
  const roots: TreeNode[] = []
  for (const node of byId.values()) {
    const parent = node.page.parent_id ? byId.get(node.page.parent_id) : undefined
    if (parent && !isAncestor(pages, node.page.id, parent.page.id)) parent.children.push(node)
    else roots.push(node)
  }
  const sort = (list: TreeNode[]) => {
    list.sort((a, b) => a.page.position - b.page.position || a.page.title.localeCompare(b.page.title, "de"))
    list.forEach((n) => sort(n.children))
    return list
  }
  return sort(roots)
}

/** True if `id` is `of` itself or one of its ancestors – a parent choice that would create a cycle. */
export function isAncestor(pages: Pick<KnowledgePage, "id" | "parent_id">[], id: string, of: string): boolean {
  const byId = new Map(pages.map((p) => [p.id, p]))
  for (let cur: string | null = of, steps = 0; cur && steps <= pages.length; cur = byId.get(cur)?.parent_id ?? null, steps++) {
    if (cur === id) return true
  }
  return false
}

/** Short plain-text excerpt around the first match, for search results. */
export function snippet(content: string, query: string, len = 120): string {
  const plain = content.replace(/```[\s\S]*?```/g, " ").replace(/[#*_`>|$[\]]/g, "").replace(/\s+/g, " ").trim()
  const i = query ? plain.toLowerCase().indexOf(query.toLowerCase()) : -1
  if (i < 0) return plain.slice(0, len)
  const start = Math.max(0, i - len / 3)
  return (start ? "…" : "") + plain.slice(start, start + len)
}
