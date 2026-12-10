import { test } from "node:test"
import assert from "node:assert/strict"
import { parseLink } from "./links.ts"

test("accepts http(s), adds https to bare hosts, rejects scripts and junk", () => {
  assert.equal(parseLink("https://moodle.uni.de/x?id=1"), "https://moodle.uni.de/x?id=1")
  assert.equal(parseLink("moodle.uni.de/kurs"), "https://moodle.uni.de/kurs")
  assert.equal(parseLink("javascript:alert(1)"), null)
  assert.equal(parseLink("JavaScript:alert(1)"), null)
  assert.equal(parseLink("data:text/html,hi"), null)
  assert.equal(parseLink("  "), null)
})
