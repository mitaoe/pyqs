import { cache } from "react"
import { paperRows } from "../paper-details"
import { rewritePaperUrls } from "../pdf-url"
import { sameNameLabels } from "../same-name-labels"
import { toPaperSummary, type CatalogResponse, type DescribedPaper } from "../types"
import { createFileSource } from "./file-source"
import { createMongoSource } from "./mongo-source"
import type { CatalogSource } from "./source"

let source: CatalogSource | null = null

function catalogSource(): CatalogSource {
  if (source) return source

  const file = process.env.CATALOG_FILE
  const mongoUri = process.env.MONGODB_URI

  if (file) {
    source = createFileSource(file)
  } else if (mongoUri) {
    source = createMongoSource(mongoUri)
  } else {
    throw new Error(
      "No catalog source configured. Set MONGODB_URI, or CATALOG_FILE to a saved GET /api/papers response (see README).",
    )
  }
  return source
}

const SUBJECT_NAMES_TTL_MS = 5 * 60 * 1000
let subjectNames: { value: Promise<string[]>; expires: number } | null = null

export const getSubjectNames = cache((): Promise<string[]> => {
  if (!subjectNames || subjectNames.expires < Date.now()) {
    const value = catalogSource()
      .readSubjectNames()
      .catch((error) => {
        subjectNames = null
        throw error
      })
    subjectNames = { value, expires: Date.now() + SUBJECT_NAMES_TTL_MS }
  }
  return subjectNames.value
})

export const getSubjectPapers = cache(async (subject: string): Promise<DescribedPaper[]> => {
  const papers = rewritePaperUrls(await catalogSource().readSubjectPapers(subject))
  const labels = sameNameLabels(papers)
  const rows = paperRows(papers, labels)
  return papers.map((paper) => {
    const label = labels.get(paper.url)
    return { ...toPaperSummary(paper), ...(label && { label }), row: rows.get(paper.url)! }
  })
})

export async function getCatalogResponse(): Promise<CatalogResponse> {
  const snapshot = await catalogSource().readSnapshot()
  return {
    meta: { ...snapshot.meta, papers: rewritePaperUrls(snapshot.papers) },
    lastUpdated: snapshot.stats.lastUpdated,
    stats: snapshot.stats,
  }
}
