// Flashcard import from plain text: Anki "Notes in Plain Text" (tab-separated) or CSV with ; or ,
// One card per line: front <sep> back. Quoted fields ("…", "" = quote) may contain separators and line breaks.

export function parseDelimited(text: string, sep: string): string[][] {
  const rows: string[][] = []
  let row: string[] = [], field = "", quoted = false
  for (let i = 0; i < text.length; i++) {
    const c = text[i]
    if (quoted) {
      if (c === '"' && text[i + 1] === '"') { field += '"'; i++ }
      else if (c === '"') quoted = false
      else field += c
    } else if (c === '"' && field === "") quoted = true
    else if (c === sep) { row.push(field); field = "" }
    else if (c === "\n" || c === "\r") {
      if (c === "\r" && text[i + 1] === "\n") i++
      row.push(field); rows.push(row); row = []; field = ""
    } else field += c
  }
  if (field || row.length) { row.push(field); rows.push(row) }
  return rows
}

/** Returns [front, back] pairs; skips Anki header lines (#…), empty lines and a "front;back" header row. */
export function parseCards(text: string): [string, string][] {
  const body = text.split(/\r?\n/).filter((l) => !l.startsWith("#")).join("\n")
  const first = body.split("\n").find((l) => l.trim()) ?? ""
  const sep = first.includes("\t") ? "\t" : first.includes(";") ? ";" : ","
  return parseDelimited(body, sep)
    .filter((r) => r.length >= 2 && r[0].trim() && r[1].trim())
    .filter((r, i) => !(i === 0 && /^(front|vorderseite|frage)$/i.test(r[0].trim())))
    .map((r) => [r[0].trim(), r[1].trim().replace(/<br\s*\/?>/gi, "\n")])
}
