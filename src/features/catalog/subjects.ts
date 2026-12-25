export const ALPHABET = "ABCDEFGHIJKLMNOPQRSTUVWXYZ".split("")

export function subjectHref(subject: string): string {
  return `/papers?subject=${encodeURIComponent(subject)}`
}

export function subjectPath(subject: string): string {
  return `/papers/${subject.split("/").map(encodeURIComponent).join("/")}`
}

export function publicSubjectHref(subject: string): string {
  return subject.includes("/") ? subjectPath(subject) : subjectHref(subject)
}

export function decodeSubjectParam(param: string): string {
  try {
    return decodeURIComponent(param)
  } catch {
    return param
  }
}

export function resolveSubject(subjects: string[], name: string): string | null {
  const wanted = name.toLowerCase()
  return subjects.find((subject) => subject.toLowerCase() === wanted) ?? null
}

export function groupSubjectsByLetter(subjects: string[]): Record<string, string[]> {
  const grouped: Record<string, string[]> = {}

  subjects.forEach((subject) => {
    const firstLetter = subject.charAt(0).toUpperCase()
    if (!grouped[firstLetter]) {
      grouped[firstLetter] = []
    }
    if (!grouped[firstLetter].includes(subject)) {
      grouped[firstLetter].push(subject)
    }
  })

  Object.keys(grouped).forEach((letter) => {
    grouped[letter].sort()
  })

  return grouped
}

export function getAvailableLetters(subjects: string[]): Set<string> {
  return new Set(subjects.map((subject) => subject.charAt(0).toUpperCase()))
}

export function getHighlightedText(
  text: string,
  query: string,
): { prefix: string; highlight: string; suffix: string } {
  const term = query.trim().toLowerCase()
  if (!term) {
    return { prefix: text, highlight: "", suffix: "" }
  }

  const index = text.toLowerCase().indexOf(term)
  if (index === -1) {
    return { prefix: text, highlight: "", suffix: "" }
  }

  return {
    prefix: text.substring(0, index),
    highlight: text.substring(index, index + term.length),
    suffix: text.substring(index + term.length),
  }
}
