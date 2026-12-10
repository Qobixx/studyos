// Pure helpers for the Developer Toolkit (run locally, no external services).

export function toBase64(text: string): string {
  const bytes = new TextEncoder().encode(text)
  let bin = ""
  for (const b of bytes) bin += String.fromCharCode(b)
  return btoa(bin)
}

/** Decodes standard or URL-safe Base64 as UTF-8. Throws on invalid input. */
export function fromBase64(b64: string): string {
  const clean = b64.trim().replace(/-/g, "+").replace(/_/g, "/").replace(/\s+/g, "")
  const padded = clean + "=".repeat((4 - (clean.length % 4)) % 4)
  const bin = atob(padded)
  return new TextDecoder("utf-8", { fatal: true }).decode(Uint8Array.from(bin, (c) => c.charCodeAt(0)))
}

export interface RegexMatch { index: number; text: string; groups: (string | undefined)[]; named?: Record<string, string | undefined> }

/** All matches of `pattern` in `text` (max 1000). Returns an error message for invalid patterns. */
export function regexMatches(pattern: string, flags: string, text: string): { matches: RegexMatch[]; error?: string } {
  if (!pattern) return { matches: [] }
  let re: RegExp
  try {
    re = new RegExp(pattern, flags.includes("g") ? flags : `${flags}g`)
  } catch (e) {
    return { matches: [], error: (e as Error).message }
  }
  const matches: RegexMatch[] = []
  for (const m of text.matchAll(re)) {
    matches.push({ index: m.index ?? 0, text: m[0], groups: m.slice(1), named: m.groups })
    if (matches.length >= 1000) break
  }
  return { matches }
}

/** Pretty-prints or minifies JSON; on error returns line/column of the problem when the engine reports a position. */
export function formatJson(input: string, indent: number | "min"): { output?: string; error?: string } {
  try {
    const value = JSON.parse(input)
    return { output: indent === "min" ? JSON.stringify(value) : JSON.stringify(value, null, indent) }
  } catch (e) {
    const msg = (e as Error).message
    const pos = /position (\d+)/.exec(msg)?.[1]
    if (pos === undefined) return { error: msg }
    const before = input.slice(0, Number(pos))
    const line = before.split("\n").length
    const col = Number(pos) - before.lastIndexOf("\n")
    return { error: `${msg} (Zeile ${line}, Spalte ${col})` }
  }
}
