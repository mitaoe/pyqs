export function isPaperFile(path: string): boolean {
  return path.toLowerCase().endsWith(".pdf")
}
