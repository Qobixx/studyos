import { test } from "node:test"
import assert from "node:assert/strict"
import { buildTree, diffLinks, isAncestor, linkify, parseLinks, renameLinks } from "./knowledge.ts"
import type { KnowledgeLink, KnowledgePage } from "./types.ts"

const page = (id: string, title: string, parent_id: string | null = null): KnowledgePage => ({
  id, title, parent_id, module_id: null, content: "", kind: "seite", status: "nicht_gelernt", position: 0,
  created_at: "", updated_at: "", is_demo: false,
})

test("parseLinks finds unique targets, ignores code", () => {
  const md = "Siehe [[SQL]] und [[sql|Abfragen]] sowie [[ JOIN ]].\n`[[NichtDas]]`\n```\n[[AuchNicht]]\n```"
  assert.deepEqual(parseLinks(md), ["SQL", "JOIN"])
})

test("linkify links existing pages and offers missing ones", () => {
  const out = linkify("[[SQL]] / [[Neu|n]]", [page("a", "SQL")])
  assert.equal(out, "[SQL](/wissen?page=a) / [n ＋](/wissen?create=Neu)")
})

test("renameLinks keeps aliases and other links", () => {
  assert.equal(renameLinks("[[SQL]] [[sql|x]] [[JOIN]]", "SQL", "SQL-Grundlagen"), "[[SQL-Grundlagen]] [[SQL-Grundlagen|x]] [[JOIN]]")
})

test("diffLinks adds new targets and removes stale ones, never self-links", () => {
  const pages = [page("a", "A"), page("b", "B"), page("c", "C")]
  const links = [{ id: "l1", source_id: "a", target_id: "c" }] as KnowledgeLink[]
  const { add, remove } = diffLinks("a", "[[B]] [[A]] [[Fehlt]]", pages, links)
  assert.deepEqual(add, ["b"])
  assert.deepEqual(remove.map((l) => l.id), ["l1"])
})

test("buildTree nests children and survives cycles", () => {
  const tree = buildTree([page("a", "A", "b"), page("b", "B", "a"), page("c", "C", "a")])
  const count = (ns: ReturnType<typeof buildTree>): number => ns.reduce((n, x) => n + 1 + count(x.children), 0)
  assert.equal(count(tree), 3)
  assert.ok(isAncestor([page("a", "A", "b"), page("b", "B")], "b", "a"))
})
