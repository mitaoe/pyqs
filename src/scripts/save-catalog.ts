import DirectoryModel from "../models/Directory"
import PaperModel from "../models/Paper"
import type { CatalogSnapshot } from "../features/catalog/types"

export function isDirectoryListing(html: string): boolean {
  return html.includes("[To Parent Directory]")
}

export function assertCompleteCrawl(
  paperCount: number,
  missedPaths: ReadonlySet<string>,
  target = "catalog",
): void {
  if (missedPaths.size > 0) {
    throw new Error(
      `The ${target} was not saved. Paths that could not be read (${missedPaths.size}):\n  ${[...missedPaths].join("\n  ")}`,
    )
  }
  if (paperCount === 0) {
    throw new Error(`The ${target} was not saved. The crawl found no papers`)
  }
}

export async function replaceCatalog(catalog: CatalogSnapshot): Promise<void> {
  await PaperModel.replaceOne({}, catalog, { upsert: true, runValidators: true })
}

export async function replaceDirectory(directory: {
  structure: object
  meta: object
  stats: object
  lastUpdated: Date
}): Promise<void> {
  await DirectoryModel.replaceOne({}, directory, { upsert: true, runValidators: true })
}
