import type { Paper } from "@/types/paper"

type NamedPaper = Pick<Paper, "fileName" | "url">

function tidyFolderName(folder: string): string {
  return decodeURIComponent(folder)
    .replace(/[_\s]+/g, " ")
    .trim()
    .replace(/\bB Tech\b/gi, "BTech")
    .replace(/\b(\w) (?=\w\b)/g, "$1")
}

function tellPapersApart(labels: string[]): boolean {
  const areDistinct = new Set(labels.map((label) => label.toLowerCase())).size === labels.length
  return areDistinct && !labels.some((label) => /^\d{4}$/.test(label))
}

function labelGroup(group: NamedPaper[]): string[] {
  const folderPaths = group.map(({ url }) => url.split("/").slice(0, -1).map(tidyFolderName))
  const sharedDepth = Math.min(...folderPaths.map((folders) => folders.length))
  const deepestFirst = Array.from({ length: sharedDepth }, (_, index) =>
    folderPaths.map((folders) => folders[sharedDepth - 1 - index]),
  )
  const lastFolders = folderPaths.map((folders) => folders[folders.length - 1])

  return (
    [...deepestFirst, lastFolders].find(tellPapersApart) ??
    group.map((_, index) => `Paper ${index + 1} of ${group.length}`)
  )
}

export function sameNameLabels(papers: NamedPaper[]): Map<string, string> {
  const groups = new Map<string, NamedPaper[]>()
  new Map(papers.map((paper) => [paper.url, paper])).forEach((paper) => {
    groups.set(paper.fileName, [...(groups.get(paper.fileName) ?? []), paper])
  })

  const labelsByUrl = new Map<string, string>()
  groups.forEach((group) => {
    if (group.length < 2) return
    labelGroup(group).forEach((label, index) => labelsByUrl.set(group[index].url, label))
  })
  return labelsByUrl
}
