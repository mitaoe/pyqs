import type { Paper } from "@/types/paper"

const CLASS_PREFIX =
  /^(DSY|FE|F[\s.]*Y|S[\s.]*Y|T[\s.]*Y|BE|M[\s.-]*tech|B[\s.-]*tech|Betch|Brtch)(?![a-z])[\s._-]*((?:B[\s.-]*tech|M[\s.-]*tech|Betch|Btecch|Btec)(?![a-z]))?|^(SY)Btech/i

const BRANCHES: Record<string, string> = {
  AI: "AI",
  AIML: "AIML",
  AS: "AS",
  CE: "CE",
  CH: "Chem",
  CHEM: "Chem",
  CIVIL: "Civil",
  COM: "Comp",
  COMP: "Comp",
  CS: "CS",
  CV: "Civil",
  DS: "DS",
  "E&TC": "E&TC",
  EC: "EC",
  ECE: "ECE",
  EL: "EL",
  ENTC: "ENTC",
  ET: "ET",
  ETC: "ETC",
  ETX: "ETX",
  EX: "EX",
  IT: "IT",
  ME: "Mech",
  MECH: "Mech",
  SE: "SE",
}

const SEMESTERS = ["I", "II", "III", "IV", "V", "VI", "VII", "VIII"]

const CLASS_SEMESTERS: Record<string, string[]> = {
  FY: ["I", "II"],
  SY: ["III", "IV"],
  DSY: ["III", "IV"],
  TY: ["V", "VI"],
}

const NUMERAL = "(?:viii|vii|vi|iv|v|iii|ii|i|[1-8])(?![a-z0-9])"

const SEMESTER = new RegExp(
  `sem(?:ester)?[\\s_.-]*(${NUMERAL})(?:[\\s_]*[&-][\\s_]*(${NUMERAL}))?`,
  "i",
)

const MONTH =
  /(?<![a-z])(jan(uary)?|feb(ruary)?|mar(ch)?|apr(il)?|may|june?|july?|aug(ust)?|sept?(ember)?|oct(ober)?|nov(ember)?|dec(ember)?)(?![a-z])/gi

function readClass(name: string): string | undefined {
  const match = name.match(CLASS_PREFIX)
  if (!match) return

  const [, first = match[3], second = ""] = match
  const written = first.toUpperCase().replace(/[^A-Z]/g, "")
  const isMtech = written === "MTECH" || /^m/i.test(second)

  if (written === "MTECH") return "M.Tech"
  if (/^(BTECH|BETCH|BRTCH)$/.test(written)) return "B.Tech"

  const year = written === "FE" ? "FY" : written
  return isMtech ? `${year} M.Tech` : year
}

function branchCodes(segment: string): { codes: string[]; isPartial: boolean } {
  const parts = segment
    .toUpperCase()
    .replace(/E\s*&\s*TC/g, "ENTC_E")
    .split(/[\s&,+/-]+/)
    .filter(Boolean)
    .map((part) => (part === "ENTC_E" ? "E&TC" : part))
  const codes = parts.map((part) => BRANCHES[part]).filter(Boolean)
  const isList = parts.every((part) => part.length <= 4)

  if (codes.length === parts.length) return { codes, isPartial: false }
  return { codes: [], isPartial: codes.length > 0 && isList }
}

function readBranch(name: string): string | undefined {
  const segments = name
    .replace(CLASS_PREFIX, "")
    .replace(new RegExp(SEMESTER, "gi"), "_")
    .replace(/(mat[a-z]*ics)-/i, "$1_")
    .replace(/([a-z])[\s-]*(?=appl[a-z]*\s+mat)/i, "$1_")
    .split("_")
    .map((segment) => branchCodes(segment.replace(/^[\s.-]+|[\s.-]+$/g, "")))

  if (segments.some((segment) => segment.isPartial)) return

  const runs: string[][] = [[]]
  segments.forEach(({ codes }) => {
    if (codes.length) runs[runs.length - 1].push(...codes)
    else runs.push([])
  })
  const found = runs.filter((run) => run.length)
  const named = found.find((codes) => codes.some((code) => code !== "AS")) ?? found[0]
  if (!named) return

  const run = named[0] === "AS" && named.length > 1 ? named.slice(1) : named

  const titleStart = run.indexOf("AIML", 1)
  return [...new Set(titleStart > 0 ? run.slice(0, titleStart) : run)].join("/")
}

function readMonth(name: string, year: string): string | undefined {
  const months = [...name.matchAll(MONTH)].map((match) => match[0].slice(0, 3).toLowerCase())
  if (new Set(months).size !== 1) return

  const month = months[0][0].toUpperCase() + months[0].slice(1)
  const printedYear = name.match(/(?<!\d)20\d\d(?!\d)/g)?.at(-1)
  return printedYear && printedYear !== year ? `${month} ${printedYear}` : month
}

function readClassAndSemester(name: string): (string | undefined)[] {
  const studyYear = readClass(name)
  const numbers = name
    .match(SEMESTER)
    ?.slice(1)
    .filter(Boolean)
    .map((value) => SEMESTERS[Number(value) - 1] ?? value.toUpperCase())
  if (!numbers) return [studyYear]

  const possible = studyYear ? CLASS_SEMESTERS[studyYear] : undefined
  if (possible && !numbers.every((number) => possible.includes(number))) return []

  return [studyYear, `Sem ${numbers.join(" & ")}`]
}

export function paperFacts({ fileName, year }: Pick<Paper, "fileName" | "year">): string | null {
  const name = fileName.replace(/\.pdf$/i, "").trim()
  const cycle = name.match(/cycle[\s_-]*(\d|iv|i{1,3})(?![a-z0-9])/i)?.[1]

  const facts = [
    readBranch(name),
    readMonth(name, year),
    ...readClassAndSemester(name),
    /re[\s_-]*exam|_re_/i.test(name) && "Re-exam",
    cycle && `Cycle ${cycle.toUpperCase()}`,
  ].filter(Boolean)

  if (facts.length < 2) return null

  const copy = name.match(/\(\d+\)$/)?.[0]
  return [...facts, copy].filter(Boolean).join(" · ")
}

const NOT_TITLE = [
  /sem(ester)?[\s_.-]*(viiii|viii|vii|vi|iv|v|iii|ii|i|\d)(?![a-z0-9])([\s_]*[&-][\s_]*(iv|v|iii|ii|i)(?![a-z]))?/gi,
  new RegExp(`(?:${MONTH.source})[\\s_\`.-]*\\d*`, "gi"),
  /cycle[\s_-]*(\d|iv|i{1,3})?/gi,
  /(?<![a-z])(re[\s_-]*exam(ination)?|re(?=_)|ese|mse|(mid|in|end)[\s_-]*sem|nep|remedial[\s_]*trerm|backlog)(?![a-z])/gi,
]

const MINOR_WORDS = new Set(["a", "and", "for", "in", "of", "on", "the", "to", "with"])

function courseTitle(fileName: string): string {
  const name = fileName
    .replace(/\.pdf$/i, "")
    .replace(/\(\d+\)\s*$/, "")
    .replace(CLASS_PREFIX, "")
    .replace(/(mat[a-z]*ics)-/i, "$1_")
  const segments = NOT_TITLE.reduce((rest, pattern) => rest.replace(pattern, "_"), name)
    .split("_")
    .map((segment) => segment.replace(/^[^a-z0-9(]+|[^a-z0-9)]+$/gi, ""))
    .filter((segment) => {
      const { codes, isPartial } = branchCodes(segment)
      return /[a-z]/i.test(segment) && (isPartial || !codes.length)
    })
  const long = segments.filter((segment) => segment.length > 5 || /\s/.test(segment))
  return (long.length ? long : segments).join(" ")
}

function titleWords(title: string): string[] {
  return title
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(/\bengg?\b/g, "engineering")
    .split(/[^a-z0-9]+/)
    .filter((word) => word && !MINOR_WORDS.has(word))
    .map((word) => (word.length > 3 ? word.replace(/s$/, "") : word))
}

function typoCount(a: string, b: string): number {
  let previous: number[] = []
  let row = Array.from({ length: b.length + 1 }, (_, j) => j)
  for (let i = 1; i <= a.length; i++) {
    const next = [i]
    for (let j = 1; j <= b.length; j++) {
      const swapped = i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]
      next[j] = Math.min(
        row[j] + 1,
        next[j - 1] + 1,
        row[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1),
        swapped ? previous[j - 2] + 1 : Infinity,
      )
    }
    previous = row
    row = next
  }
  return row[b.length]
}

function partNumbers(words: string[]): string {
  return words.filter((word) => /^(i{1,3}|iv|v|\d+)$/.test(word)).join()
}

export function namesAnotherCourse(fileName: string, subject: string): boolean {
  const expected = titleWords(subject)
  const written = titleWords(courseTitle(fileName))
  if (!written.length) return false
  if (partNumbers(expected) !== partNumbers(written)) return true

  const a = expected.join("")
  const b = written.join("")
  if (typoCount(a, b) <= Math.floor(Math.max(a.length, b.length) * 0.12)) return false

  return (
    expected.length !== written.length ||
    expected.some((word, index) => {
      const allowed = word.length > 6 ? 2 : word.length > 3 ? 1 : 0
      return typoCount(word, written[index]) > allowed
    })
  )
}

export interface PaperRow {
  summary: string
  fileName?: string
}

type RowPaper = Pick<Paper, "fileName" | "url" | "year" | "examType" | "standardSubject">

function shownFileName({ fileName, examType }: RowPaper): string {
  return examType === "MSE" ? fileName.replace(/[_ ]ESE(?=[_ .])/i, "") : fileName
}

export function paperRows(
  papers: RowPaper[],
  labelsByUrl: Map<string, string>,
): Map<string, PaperRow> {
  const rows = [...new Map(papers.map((paper) => [paper.url, paper])).values()].map((paper) => {
    const facts = paperFacts(paper)
    const key = JSON.stringify([paper.year, paper.examType, labelsByUrl.get(paper.url), facts])
    return { paper, facts, key }
  })
  const counts = new Map<string, number>()
  rows.forEach(({ key }) => counts.set(key, (counts.get(key) ?? 0) + 1))

  return new Map(
    rows.map(({ paper, facts, key }) => {
      const fileName = shownFileName(paper)
      if (!facts) return [paper.url, { summary: fileName }]
      const needsName =
        counts.get(key)! > 1 || namesAnotherCourse(paper.fileName, paper.standardSubject)
      return [paper.url, { summary: facts, fileName: needsName ? fileName : undefined }]
    }),
  )
}
