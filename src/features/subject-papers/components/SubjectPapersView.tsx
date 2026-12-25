"use client"

import { useCallback, useEffect, useLayoutEffect, useState } from "react"
import { useRouter } from "next/navigation"
import { AnimatePresence } from "motion/react"
import { toast } from "sonner"
import FadeIn from "@/components/animations/FadeIn"
import { scrollToTop } from "@/components/layout/scroll-container"
import { recordOpenedFromList } from "@/features/catalog/opened-from-list"
import type { DescribedPaper } from "@/features/catalog/types"
import PDFViewer from "@/features/pdf-viewer/PDFViewer"
import { useServerStatus } from "@/features/server-status/ServerStatusProvider"
import { useIsHydrated } from "@/hooks/useIsHydrated"
import { showRestored } from "@/lib/history-entry"
import { useBatchDownload } from "../hooks/useBatchDownload"
import { useOverlayHistory } from "../hooks/useOverlayHistory"
import { usePaperDownload } from "../hooks/usePaperDownload"
import { usePaperFilters } from "../hooks/usePaperFilters"
import { usePaperSelection } from "../hooks/usePaperSelection"
import { usePublicSubjectUrl } from "../hooks/usePublicSubjectUrl"
import { useViewMode } from "../hooks/useViewMode"
import BatchDownloadButton from "./BatchDownloadButton"
import BatchDownloadDialog from "./BatchDownloadDialog"
import EmptyPapers from "./EmptyPapers"
import PaperCards from "./PaperCards"
import PapersToolbar from "./PapersToolbar"

const UNKNOWN_SUBJECT_REDIRECT_MS = 1500

interface SubjectPapersViewProps {
  subject: string
  papers: DescribedPaper[]
  isKnownSubject: boolean
}

export default function SubjectPapersView({
  subject,
  papers,
  isKnownSubject,
}: SubjectPapersViewProps) {
  const router = useRouter()
  const { isServerDown } = useServerStatus()
  const isHydrated = useIsHydrated()
  const [arrivedByNavigation] = useState(isHydrated)
  const { viewMode, chosenViewMode, setViewMode } = useViewMode()
  usePublicSubjectUrl(subject)
  const overlayHistory = useOverlayHistory()
  const { previewUrl, openOverlay, closeOverlay, showPreview } = overlayHistory
  const filtersState = usePaperFilters(papers, overlayHistory)
  const { filteredPapers, filters } = filtersState
  const selection = usePaperSelection(filteredPapers, overlayHistory)
  const paperDownload = usePaperDownload()
  const { download, isDownloading, refuseWhenDown, recordFailure } = paperDownload
  const batch = useBatchDownload(
    selection.selectedList,
    filters,
    selection.deselectDownloaded,
    paperDownload,
  )
  const closePreview = useCallback(() => closeOverlay("preview"), [closeOverlay])

  useEffect(() => {
    recordOpenedFromList(subject)
  }, [subject])

  useEffect(() => {
    if (arrivedByNavigation) scrollToTop()
  }, [arrivedByNavigation])

  useLayoutEffect(() => {
    if (isHydrated) showRestored()
  }, [isHydrated])

  useEffect(() => {
    if (isKnownSubject) return

    toast.error(`Subject "${subject}" not found`, {
      description: "Redirecting to the subject list",
      duration: 4000,
    })
    const timer = setTimeout(() => router.replace("/papers"), UNKNOWN_SUBJECT_REDIRECT_MS)
    return () => clearTimeout(timer)
  }, [isKnownSubject, subject, router])

  if (!filteredPapers.length) {
    return <EmptyPapers subject={subject} totalCount={papers.length} filtersState={filtersState} />
  }

  const previewPaper = papers.find((paper) => paper.url === previewUrl)
  const previewIndex = filteredPapers.findIndex((paper) => paper.url === previewUrl)
  const hasPreviousPaper = previewIndex > 0
  const hasNextPaper = previewIndex >= 0 && previewIndex < filteredPapers.length - 1

  const openPreview = async (paper: DescribedPaper) => {
    if (isServerDown && (await refuseWhenDown([paper], "Preview is unavailable."))) return
    openOverlay("preview", paper.url)
  }

  const collectionProps = {
    papers: filteredPapers,
    isSelectMode: selection.isSelectMode,
    isSelected: selection.isSelected,
    onToggleSelected: selection.togglePaper,
    onPreview: openPreview,
    onDownload: download,
    isDownloading,
  }

  return (
    <div className="container mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-6 sm:py-8 relative">
      <PapersToolbar
        subject={subject}
        paperCount={filteredPapers.length}
        totalCount={papers.length}
        filtersState={filtersState}
        selection={selection}
        viewMode={viewMode}
        onViewModeChange={setViewMode}
      />

      <FadeIn>
        <PaperCards key={chosenViewMode} view={viewMode} {...collectionProps} />
      </FadeIn>

      {selection.isSelectMode && selection.selectedCount > 0 && (
        <BatchDownloadButton selectedCount={selection.selectedCount} onClick={batch.start} />
      )}

      {batch.progress && (
        <BatchDownloadDialog
          progress={batch.progress}
          onClose={batch.close}
          onRetry={batch.retry}
        />
      )}

      <AnimatePresence>
        {previewPaper && (
          <PDFViewer
            key="pdf-viewer"
            paper={previewPaper}
            label={previewPaper.label}
            row={previewPaper.row}
            onClose={closePreview}
            onFailure={recordFailure}
            onDownload={(loaded) => download(previewPaper, loaded)}
            isDownloading={isDownloading(previewPaper)}
            onPrev={
              hasPreviousPaper ? () => showPreview(filteredPapers[previewIndex - 1].url) : undefined
            }
            onNext={
              hasNextPaper ? () => showPreview(filteredPapers[previewIndex + 1].url) : undefined
            }
          />
        )}
      </AnimatePresence>
    </div>
  )
}
