const entryId = (name: string): string | undefined => window.history.state?.[name]

export function ensureEntryId(name: string): string {
  const existing = entryId(name)
  if (existing) return existing

  const id = `${Date.now()}-${Math.random()}`
  window.history.replaceState({ ...window.history.state, [name]: id }, "")
  return id
}

export function readEntryValue<T>(name: string): T | undefined {
  if (typeof window === "undefined") return
  const id = entryId(name)
  if (!id) return
  try {
    const value = sessionStorage.getItem(`${name}:${id}`)
    return value === null ? undefined : JSON.parse(value)
  } catch (error) {
    console.warn(`Failed to read "${name}" from sessionStorage:`, error)
  }
}

export function writeEntryValue(name: string, id: string, value: unknown): void {
  try {
    sessionStorage.setItem(`${name}:${id}`, JSON.stringify(value))
  } catch (error) {
    console.warn(`Failed to save "${name}" to sessionStorage:`, error)
  }
}

let subjectOpenedFromList: string | undefined

export function markOpenedFromList(subject: string | undefined): void {
  subjectOpenedFromList = subject
}

export function recordOpenedFromList(subject: string): void {
  if (subjectOpenedFromList !== subject) return

  subjectOpenedFromList = undefined
  window.history.replaceState({ ...window.history.state, fromList: true }, "")
}

export const wasOpenedFromList = (): boolean => window.history.state?.fromList === true
