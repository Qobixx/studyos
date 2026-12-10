"use client"

import { cachedRows, deleteRow, insertRow, load, updateRow } from "./db/store"
import { diffLinks, findByTitle, parseLinks, renameLinks } from "./knowledge"
import type { KnowledgePage } from "./types"

type Editable = Pick<KnowledgePage, "title" | "content" | "module_id" | "parent_id" | "kind" | "status">

async function ensureLoaded() {
  await Promise.all((["knowledge_pages", "knowledge_links"] as const).filter((t) => !cachedRows(t).length).map(load))
}

/** Makes knowledge_links match the [[links]] in one page's content. */
export async function syncLinks(sourceId: string, content: string) {
  const { add, remove } = diffLinks(sourceId, content, cachedRows("knowledge_pages"), cachedRows("knowledge_links"))
  for (const target_id of add) await insertRow("knowledge_links", { source_id: sourceId, target_id })
  for (const l of remove) await deleteRow("knowledge_links", l.id)
}

/** Pages that mention `title` get their links re-synced (after a page with that title appears). */
async function resolveMentions(title: string) {
  for (const p of cachedRows("knowledge_pages")) {
    if (parseLinks(p.content).some((t) => findByTitle([{ id: "", title: t }], title))) await syncLinks(p.id, p.content)
  }
}

export async function createPage(initial: Partial<Editable> = {}) {
  await ensureLoaded()
  const siblings = cachedRows("knowledge_pages").filter((p) => p.parent_id === (initial.parent_id ?? null) && p.module_id === (initial.module_id ?? null))
  const page = await insertRow("knowledge_pages", {
    title: "Neue Seite", content: "", module_id: null, parent_id: null, kind: "seite", status: "nicht_gelernt",
    ...initial, position: siblings.length,
  })
  await resolveMentions(page.title)
  return page
}

/** Saves edits and keeps knowledge_links in sync with the content. */
export async function savePage(prev: KnowledgePage, next: Editable) {
  await updateRow("knowledge_pages", prev.id, next)
  if (next.content !== prev.content) await syncLinks(prev.id, next.content)
}

/**
 * After a rename (called once when the title field is left, not per keystroke):
 * rewrites [[Alter Titel]] in other pages and resolves links that now match.
 * Returns false if another page already has the new title (links would be ambiguous).
 */
export async function renameReferences(pageId: string, from: string, to: string) {
  from = from.trim()
  to = to.trim()
  if (!from || !to || from.toLowerCase() === to.toLowerCase()) return true
  const others = cachedRows("knowledge_pages").filter((p) => p.id !== pageId)
  if (findByTitle(others, to)) return false
  if (!findByTitle(others, from)) {
    for (const p of others) {
      const content = renameLinks(p.content, from, to)
      if (content !== p.content) await updateRow("knowledge_pages", p.id, { content })
    }
  }
  await resolveMentions(from) // pages still pointing at the old title lose the link
  await resolveMentions(to)
  return true
}

export async function deletePage(id: string) {
  await deleteRow("knowledge_pages", id) // children move to top level, links cascade
}
