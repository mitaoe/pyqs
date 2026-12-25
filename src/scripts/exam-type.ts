import {
  examMappings,
  examMarkers,
  examMonths,
  examSessions,
  midSemsNamedEse,
  STANDARD_VALUES,
} from "../config/mappings"

function normalize(value: string): string {
  return value.replace(/_/g, " ").replace(/\s+/g, " ").toUpperCase()
}

function findExamType(text: string, mappings: Record<string, string>): string | undefined {
  return Object.entries(mappings).find(([pattern]) =>
    new RegExp(`\\b${pattern}\\b`).test(text),
  )?.[1]
}

export function parseExamType(filePath: string, fileName: string): string {
  const name = normalize(fileName)
  const path = normalize(decodeURIComponent(filePath))
  const folders = path.slice(0, path.lastIndexOf("/") + 1)

  if (midSemsNamedEse.test(path)) {
    return STANDARD_VALUES.EXAM_TYPES.MSE
  }

  return (
    findExamType(name, examMarkers) ??
    findExamType(folders, examMarkers) ??
    examSessions.find(([session]) => session.test(path))?.[1] ??
    findExamType(folders, examMonths) ??
    findExamType(name, examMonths) ??
    findExamType(name, examMappings) ??
    "Unknown"
  )
}
