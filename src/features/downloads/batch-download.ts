import { toast } from "sonner"
import type { PaperFilters } from "@/features/catalog/papers"
import { loadPdf } from "./load-pdf"
import { saveBlob } from "./save-blob"
import type { BatchDownloadProgress, DownloadablePaper, ProgressCallback } from "./types"
import { formatZipFilename, zipEntryNames } from "./zip-filename"

export const MAX_BATCH_PAPERS = 50

const DOWNLOAD_START = 5
const DOWNLOAD_END = 85
const ZIP_END = 95

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))

function downloadPercentage(done: number, total: number): number {
  return DOWNLOAD_START + (done / total) * (DOWNLOAD_END - DOWNLOAD_START)
}

async function paperBytes(
  paper: DownloadablePaper,
  onFraction: (fraction: number) => void,
): Promise<ArrayBuffer> {
  const { blob, saved } = await loadPdf(paper.url, paper.fileName, paper, {
    onProgress: (received, total) => total && onFraction(Math.min(received / total, 1)),
  })
  await saved
  return blob.arrayBuffer()
}

function uniqueByUrl<T extends { url: string }>(papers: T[]): T[] {
  const seenUrls = new Set<string>()
  return papers.filter((paper) => {
    if (seenUrls.has(paper.url)) return false
    seenUrls.add(paper.url)
    return true
  })
}

export async function batchDownloadPapers(
  papers: DownloadablePaper[],
  filters: Partial<PaperFilters> = {},
  onProgress?: ProgressCallback,
): Promise<boolean> {
  try {
    if (!papers || papers.length === 0) {
      toast.error("No papers selected for download")
      return false
    }

    const uniquePapers = uniqueByUrl(papers)

    if (uniquePapers.length > MAX_BATCH_PAPERS) {
      const errorMsg = `Maximum ${MAX_BATCH_PAPERS} papers can be downloaded at once`
      toast.error(errorMsg)
      onProgress?.({
        totalPapers: uniquePapers.length,
        completed: 0,
        status: "error",
        error: errorMsg,
        percentage: 0,
      })
      return false
    }

    const JSZip = (await import("jszip")).default
    const zip = new JSZip()
    const entryNames = zipEntryNames(uniquePapers)

    const progress: BatchDownloadProgress = {
      totalPapers: uniquePapers.length,
      completed: 0,
      status: "preparing",
      percentage: 0,
      failedCount: 0,
    }
    const report = () => onProgress?.({ ...progress })

    report()

    let successCount = 0
    let errorCount = 0
    const advanceTo = (done: number) => {
      const percentage = downloadPercentage(done, uniquePapers.length)
      if (Math.round(percentage) === Math.round(progress.percentage!)) return
      progress.percentage = percentage
      report()
    }

    progress.status = "downloading"

    for (let i = 0; i < uniquePapers.length; i++) {
      const paper = uniquePapers[i]
      progress.currentPaper = `Downloading ${i + 1} of ${uniquePapers.length}`
      progress.percentage = downloadPercentage(i, uniquePapers.length)
      report()

      try {
        const bytes = await paperBytes(paper, (fraction) => advanceTo(i + fraction))
        zip.file(entryNames.get(paper.url)!, bytes)
        successCount++
      } catch (error) {
        console.error(`Error processing ${paper.fileName}:`, error)
        errorCount++
        progress.failedCount = errorCount
      }

      progress.completed = i + 1
      progress.percentage = downloadPercentage(progress.completed, uniquePapers.length)
      report()
    }

    if (successCount === 0) {
      progress.status = "error"
      progress.error = "Failed to fetch any of the requested papers"
      progress.percentage = 0
      report()
      return false
    }

    progress.completed = uniquePapers.length
    progress.status = "processing"
    progress.percentage = DOWNLOAD_END
    progress.currentPaper = `Compressing ${successCount} papers`
    progress.failedCount = errorCount
    report()

    let lastZipUpdate = 0
    const zipBlob = await zip.generateAsync(
      { type: "blob", compression: "STORE" },
      ({ percent }) => {
        const now = Date.now()
        if (now - lastZipUpdate < 150 && percent < 100) return
        lastZipUpdate = now
        progress.percentage = DOWNLOAD_END + (percent / 100) * (ZIP_END - DOWNLOAD_END)
        report()
      },
    )

    progress.status = "sending"
    progress.percentage = ZIP_END
    progress.currentPaper = "Preparing download"
    report()

    await wait(300)

    progress.percentage = 98
    progress.currentPaper = "Starting download"
    report()

    saveBlob(zipBlob, formatZipFilename(uniquePapers, filters))

    progress.status = "complete"
    progress.percentage = 100
    progress.currentPaper =
      errorCount > 0
        ? `${successCount} papers downloaded • ${errorCount} failed`
        : `${successCount} papers downloaded`
    report()

    return true
  } catch (error) {
    console.error("Batch download failed:", error)

    onProgress?.({
      totalPapers: papers.length,
      completed: 0,
      status: "error",
      error: error instanceof Error ? error.message : "Unknown error",
      percentage: 0,
    })
    toast.error("Failed to create batch download")
    return false
  }
}
