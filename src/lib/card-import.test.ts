import { test } from "node:test"
import assert from "node:assert/strict"
import { parseCards } from "./card-import.ts"

test("anki tab export with header lines", () => {
  assert.deepEqual(parseCards("#separator:tab\n#html:true\nWas ist 2NF?\tKeine partiellen Abhängigkeiten<br>vom Schlüssel\n"), [
    ["Was ist 2NF?", "Keine partiellen Abhängigkeiten\nvom Schlüssel"],
  ])
})

test("csv with semicolons, quotes and header row", () => {
  assert.deepEqual(parseCards('Frage;Antwort\n"A; B?";"Er sagte ""ja""\nzweite Zeile"\nleer;\n'), [
    ["A; B?", 'Er sagte "ja"\nzweite Zeile'],
  ])
})

test("comma csv", () => {
  assert.deepEqual(parseCards("O(n log n)?,Mergesort\r\nO(1)?,Hash-Lookup"), [["O(n log n)?", "Mergesort"], ["O(1)?", "Hash-Lookup"]])
})
