import { readEntry, writeEntry } from "@/lib/history-entry"

let subjectOpenedFromList: string | undefined

export function markOpenedFromList(subject: string | undefined): void {
  subjectOpenedFromList = subject
}

export function recordOpenedFromList(subject: string): void {
  if (subjectOpenedFromList !== subject) return

  subjectOpenedFromList = undefined
  writeEntry({ fromList: true })
}

export const wasOpenedFromList = (): boolean => readEntry("fromList") === true
