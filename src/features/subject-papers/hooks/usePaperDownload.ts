"use client"

import { useRef, useState } from "react"
import { toast } from "sonner"
import type { PaperFilters } from "@/features/catalog/papers"
import type { PaperSummary } from "@/features/catalog/types"
import { batchDownloadPapers } from "@/features/downloads/batch-download"
import { downloadFile } from "@/features/downloads/download-file"
import { getCacheManager } from "@/features/downloads/pdf-cache/manager"
import { saveBlob } from "@/features/downloads/save-blob"
import type { ProgressCallback } from "@/features/downloads/types"
import { useServerStatus } from "@/features/server-status/ServerStatusProvider"

export function usePaperDownload() {
  const { isServerDown, recordFailure } = useServerStatus()
  const [activeDownloads, setActiveDownloads] = useState<Set<string>>(new Set())
  const activeDownloadsRef = useRef<Set<string>>(new Set())

  const refuseWhenDown = async (
    papers: PaperSummary[],
    consequence = "Please try again later.",
  ) => {
    if (!isServerDown) return false
    const saved = await Promise.all(papers.map((paper) => getCacheManager().hasPdf(paper.url)))
    if (saved.every(Boolean)) return false
    toast.error(`Paper storage is currently unreachable. ${consequence}`)
    return true
  }

  const download = async (paper: PaperSummary, loaded?: { blob: Blob; fileName: string }) => {
    if (loaded) {
      saveBlob(loaded.blob, loaded.fileName)
      return true
    }

    if (activeDownloadsRef.current.has(paper.url)) return false

    activeDownloadsRef.current.add(paper.url)
    setActiveDownloads(new Set(activeDownloadsRef.current))

    try {
      if (await refuseWhenDown([paper])) return false
      const success = await downloadFile(paper.url, paper.fileName, paper)
      if (!success) recordFailure()
      return success
    } finally {
      activeDownloadsRef.current.delete(paper.url)
      setActiveDownloads(new Set(activeDownloadsRef.current))
    }
  }

  const downloadZip = async (
    papers: PaperSummary[],
    filters: PaperFilters,
    onProgress: ProgressCallback,
  ) => {
    let failed = false
    await batchDownloadPapers(papers, filters, (progress) => {
      failed ||= progress.status === "error" || Boolean(progress.failedCount)
      onProgress(progress)
    })
    if (failed) recordFailure()
  }

  return {
    download,
    downloadZip,
    isDownloading: (paper: PaperSummary) => activeDownloads.has(paper.url),
    refuseWhenDown,
    recordFailure,
  }
}

export type PaperDownload = ReturnType<typeof usePaperDownload>
