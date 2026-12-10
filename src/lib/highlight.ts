// Small dependency-free syntax highlighter for the languages StudyOS supports.
// shortcut: regex tokenizer (comments, strings, numbers, keywords), no real parser; nested
// template strings or heredocs may be coloured wrongly. Swap for Shiki if that ever matters.

export type TokenKind = "plain" | "comment" | "string" | "number" | "keyword" | "type" | "tag"
export interface Token { kind: TokenKind; text: string }

export const LANGUAGES: Record<string, string> = {
  java: "Java", python: "Python", javascript: "JavaScript", typescript: "TypeScript", c: "C", cpp: "C++",
  sql: "SQL", html: "HTML", css: "CSS", bash: "Bash", json: "JSON", text: "Text",
}

const ALIASES: Record<string, string> = { js: "javascript", jsx: "javascript", ts: "typescript", tsx: "typescript", py: "python", "c++": "cpp", sh: "bash", shell: "bash", zsh: "bash" }

const C_LIKE = "if else for while do switch case default break continue return goto sizeof struct union enum typedef static const void extern volatile register inline"
const KEYWORDS: Record<string, string> = {
  java: "abstract assert boolean break byte case catch char class const continue default do double else enum extends final finally float for if implements import instanceof int interface long native new package private protected public return short static super switch synchronized this throw throws transient try void volatile while var record true false null",
  python: "and as assert async await break class continue def del elif else except False finally for from global if import in is lambda None nonlocal not or pass raise return True try while with yield self",
  javascript: "async await break case catch class const continue debugger default delete do else export extends false finally for from function if import in instanceof let new null of return super switch this throw true try typeof undefined var void while yield",
  typescript: "abstract any as async await boolean break case catch class const continue declare default delete do else enum export extends false finally for from function if implements import in infer instanceof interface keyof let namespace never new null number object of private protected public readonly return satisfies static string super switch this throw true try type typeof undefined unknown var void while yield",
  c: `${C_LIKE} int char float double long short signed unsigned NULL include define`,
  cpp: `${C_LIKE} int char float double long short signed unsigned bool true false nullptr class public private protected virtual override template typename namespace using new delete this auto const_cast static_cast std include define`,
  sql: "select from where and or not insert into values update set delete create table alter drop index view join inner left right full outer on as group by order having limit offset distinct union all exists in is null primary key foreign references default check unique between like case when then else end count sum avg min max begin commit rollback transaction",
  bash: "if then else elif fi for while do done case esac function in return export local echo cd git npm",
  css: "important",
}

interface Rules { line?: string[]; block?: [string, string][]; quotes: string[]; caseless?: boolean }
const RULES: Record<string, Rules> = {
  java: { line: ["//"], block: [["/*", "*/"]], quotes: ['"', "'"] },
  javascript: { line: ["//"], block: [["/*", "*/"]], quotes: ['"', "'", "`"] },
  typescript: { line: ["//"], block: [["/*", "*/"]], quotes: ['"', "'", "`"] },
  c: { line: ["//"], block: [["/*", "*/"]], quotes: ['"', "'"] },
  cpp: { line: ["//"], block: [["/*", "*/"]], quotes: ['"', "'"] },
  python: { line: ["#"], block: [['"""', '"""'], ["'''", "'''"]], quotes: ['"', "'"] },
  sql: { line: ["--"], block: [["/*", "*/"]], quotes: ["'", '"'], caseless: true },
  bash: { line: ["#"], quotes: ['"', "'"] },
  css: { block: [["/*", "*/"]], quotes: ['"', "'"] },
  html: { block: [["<!--", "-->"]], quotes: ['"', "'"] },
  json: { quotes: ['"'] },
}

export function normalizeLang(lang: string | undefined): string {
  const l = (lang ?? "").toLowerCase()
  return ALIASES[l] ?? l
}

export function tokenize(code: string, language: string): Token[] {
  const lang = normalizeLang(language)
  const rules = RULES[lang]
  if (!rules) return [{ kind: "plain", text: code }]
  const words = new Set((KEYWORDS[lang] ?? "").split(" ").filter(Boolean))
  const out: Token[] = []
  const push = (kind: TokenKind, text: string) => {
    const last = out[out.length - 1]
    if (last && last.kind === kind) last.text += text
    else out.push({ kind, text })
  }
  let i = 0
  outer: while (i < code.length) {
    for (const [open, close] of rules.block ?? []) {
      if (code.startsWith(open, i)) {
        const end = code.indexOf(close, i + open.length)
        const stop = end < 0 ? code.length : end + close.length
        push(open.startsWith('"') || open.startsWith("'") ? "string" : "comment", code.slice(i, stop))
        i = stop
        continue outer
      }
    }
    for (const marker of rules.line ?? []) {
      if (code.startsWith(marker, i)) {
        const end = code.indexOf("\n", i)
        const stop = end < 0 ? code.length : end
        push("comment", code.slice(i, stop))
        i = stop
        continue outer
      }
    }
    const ch = code[i]
    if (rules.quotes.includes(ch)) {
      let j = i + 1
      while (j < code.length && code[j] !== ch && !(code[j] === "\n" && ch !== "`")) j += code[j] === "\\" ? 2 : 1
      push("string", code.slice(i, Math.min(j + 1, code.length)))
      i = j + 1
      continue
    }
    if (lang === "html" && ch === "<") {
      const m = /^<\/?[a-zA-Z][\w-]*/.exec(code.slice(i))
      if (m) { push("tag", m[0]); i += m[0].length; continue }
    }
    const num = /^\d+(\.\d+)?/.exec(code.slice(i))
    if (num && !/[\w$]/.test(code[i - 1] ?? "")) { push("number", num[0]); i += num[0].length; continue }
    const word = /^[A-Za-z_$][\w$]*/.exec(code.slice(i))
    if (word) {
      const w = word[0]
      const kw = words.has(rules.caseless ? w.toLowerCase() : w)
      push(kw ? "keyword" : /^[A-Z][a-z]\w*$/.test(w) && lang !== "sql" ? "type" : "plain", w)
      i += w.length
      continue
    }
    push("plain", ch)
    i++
  }
  return out
}

export const TOKEN_CLASS: Record<TokenKind, string> = {
  plain: "",
  comment: "text-muted-foreground italic",
  string: "text-emerald-600 dark:text-emerald-400",
  number: "text-amber-600 dark:text-amber-400",
  keyword: "text-violet-600 dark:text-violet-400",
  type: "text-sky-600 dark:text-sky-400",
  tag: "text-rose-600 dark:text-rose-400",
}
