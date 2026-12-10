/** Only http(s) links, so a pasted "javascript:" URL can never run when clicked. */
export function parseLink(raw: string): string | null {
  const v = raw.trim()
  try {
    const u = new URL(/^[a-z][a-z0-9+.-]*:/i.test(v) ? v : `https://${v}`)
    return u.protocol === "https:" || u.protocol === "http:" ? u.href : null
  } catch {
    return null
  }
}
