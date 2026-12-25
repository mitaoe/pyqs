const SHORT_FORMS: [shortForms: string[], subjects: string[]][] = [
  [
    ["m1", "math 1", "maths 1", "mathematics 1", "mathematics i"],
    ["Calculus and Differential Equations"],
  ],
  [
    ["m2", "math 2", "maths 2", "mathematics 2", "mathematics ii"],
    ["Statistics and Integral Calculus"],
  ],
  [["m3", "math 3", "maths 3", "mathematics 3", "mathematics iii"], ["Applied Mathematics"]],
  [
    ["math", "maths", "mathematics"],
    [
      "Calculus and Differential Equations",
      "Statistics and Integral Calculus",
      "Applied Mathematics",
      "Computing and Higher Mathematics",
    ],
  ],
  [["dbms"], ["Database Management System"]],
  [["dsa"], ["Data Structures", "Advanced Data Structures"]],
  [["oop"], ["Object Oriented Technology"]],
  [["thermo"], ["Chemical Engineering Thermodynamics"]],
  [["lpsoc", "lopoc"], ["Low Power SOC Architecture and Applications"]],
]

const MINOR_WORDS = new Set(["and", "for", "in", "of", "the", "to"])
const MIN_TYPO_LENGTH = 5

function toWords(text: string): string[] {
  return text
    .toLowerCase()
    .replaceAll("&", " and ")
    .split(/[^a-z0-9]+/)
    .filter(Boolean)
}

function singularForms(word: string): string[] {
  const forms = [word]
  if (word.length > 3 && word.endsWith("s")) forms.push(word.slice(0, -1))
  if (word.length > 4 && word.endsWith("es")) forms.push(word.slice(0, -2))
  if (word.length > 4 && word.endsWith("ies")) forms.push(`${word.slice(0, -3)}y`)
  return forms
}

function isWithinOneEdit(a: string, b: string): boolean {
  if (Math.abs(a.length - b.length) > 1) return false
  let i = 0
  while (i < a.length && a[i] === b[i]) i++
  if (a.length > b.length) return a.slice(i + 1) === b.slice(i)
  if (a.length < b.length) return a.slice(i) === b.slice(i + 1)
  const isSwap = a[i] === b[i + 1] && a[i + 1] === b[i] && a.slice(i + 2) === b.slice(i + 2)
  return isSwap || a.slice(i + 1) === b.slice(i + 1)
}

function startsWord(typed: string, words: string[]): boolean {
  return singularForms(typed).some((form) => words.some((word) => word.startsWith(form)))
}

function nearlyStartsWord(typed: string, words: string[]): boolean {
  if (typed.length < MIN_TYPO_LENGTH) return false
  return words.some((word) =>
    [-1, 0, 1].some((extra) => isWithinOneEdit(typed, word.slice(0, typed.length + extra))),
  )
}

function rankSubject(subject: string, typed: string[]): number | null {
  const words = toWords(subject)
  const name = words.join(" ")
  const phrase = typed.join(" ")
  const joined = typed.join("")
  const initials =
    words.length > 1
      ? [words, words.filter((word) => !MINOR_WORDS.has(word))].map((list) =>
          list.map((word) => word[0]).join(""),
        )
      : []

  if (name === phrase) return 0
  if (initials.includes(joined)) return 1
  if (name.startsWith(phrase)) return 2
  if (typed.every((word) => startsWord(word, words))) return 3
  if (joined.length > 1 && initials.some((letters) => letters.startsWith(joined))) return 4
  if (name.includes(phrase)) return 5
  return null
}

function rankTypo(subject: string, typed: string[]): number | null {
  const words = toWords(subject)
  const matches = typed.every((word) => startsWord(word, words) || nearlyStartsWord(word, words))
  return matches ? words.length : null
}

function rankAll(subjects: string[], rank: (subject: string) => number | null) {
  return subjects.flatMap((subject) => {
    const score = rank(subject)
    return score === null ? [] : [{ subject, score }]
  })
}

export function searchSubjects(subjects: string[], query: string, limit: number = 10): string[] {
  const typed = toWords(query)
  if (!typed.length) return []

  const joined = typed.join("")
  const known = SHORT_FORMS.find(([shortForms]) =>
    shortForms.some((shortForm) => toWords(shortForm).join("") === joined),
  )?.[1]

  let matches = rankAll(subjects, (subject) => {
    const position = known?.indexOf(subject) ?? -1
    return position >= 0 ? 0.5 + position / 100 : rankSubject(subject, typed)
  })
  if (!matches.length) matches = rankAll(subjects, (subject) => rankTypo(subject, typed))

  return matches
    .sort((a, b) => a.score - b.score || a.subject.localeCompare(b.subject))
    .slice(0, limit)
    .map((match) => match.subject)
}
