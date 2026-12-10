import { test } from "node:test"
import assert from "node:assert/strict"
import { tokenize } from "./highlight.ts"

const kinds = (code: string, lang: string) => tokenize(code, lang).filter((t) => t.kind !== "plain").map((t) => `${t.kind}:${t.text}`)

test("java: keywords, strings, comments, numbers, types", () => {
  assert.deepEqual(kinds('public int x = 42; // hi\nString s = "a\\"b";', "java"), [
    "keyword:public", "keyword:int", "number:42", "comment:// hi", "type:String", 'string:"a\\"b"',
  ])
})

test("sql keywords are case-insensitive, -- comments", () => {
  assert.deepEqual(kinds("SELECT name FROM t -- x", "sql"), ["keyword:SELECT", "keyword:FROM", "comment:-- x"])
})

test("python block strings and aliases", () => {
  assert.deepEqual(kinds('def f():\n  """doc"""', "py"), ["keyword:def", 'string:"""doc"""'])
})

test("unknown language stays plain and text is preserved", () => {
  const code = "a < b && c"
  assert.equal(tokenize(code, "brainfuck").map((t) => t.text).join(""), code)
  assert.equal(tokenize('x = "unterminated', "javascript").map((t) => t.text).join(""), 'x = "unterminated')
})
