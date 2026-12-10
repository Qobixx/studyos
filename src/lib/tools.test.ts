import { test } from "node:test"
import assert from "node:assert/strict"
import { formatJson, fromBase64, regexMatches, toBase64 } from "./tools.ts"

test("base64 round-trips UTF-8 and accepts URL-safe input", () => {
  assert.equal(toBase64("Prüfung ✓"), "UHLDvGZ1bmcg4pyT")
  assert.equal(fromBase64("UHLDvGZ1bmcg4pyT"), "Prüfung ✓")
  assert.equal(fromBase64(toBase64("??>>").replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "")), "??>>")
  assert.throws(() => fromBase64("%%%"))
})

test("regex matches with groups, invalid pattern reports error", () => {
  const r = regexMatches("(\\d+)-(?<b>\\w)", "", "12-a 7-b")
  assert.equal(r.matches.length, 2)
  assert.deepEqual(r.matches[1].groups, ["7", "b"])
  assert.equal(r.matches[1].named?.b, "b")
  assert.ok(regexMatches("(", "", "x").error)
  assert.equal(regexMatches("", "", "x").matches.length, 0)
})

test("json format, minify, error position", () => {
  assert.equal(formatJson('{"a":[1,2]}', 2).output, '{\n  "a": [\n    1,\n    2\n  ]\n}')
  assert.equal(formatJson('{ "a" : 1 }', "min").output, '{"a":1}')
  assert.ok(formatJson('{"a":}', 2).error)
})
