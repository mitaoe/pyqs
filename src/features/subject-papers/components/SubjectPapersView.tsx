"use client"

import { useCallback, useEffect, useMemo } from "react"
import { useRouter } from "next/navigation"
import { AnimatePresence } from "motion/react"
import { toast } from "sonner"
import FadeIn from "@/components/animations/FadeIn"
import { scrollToTop } from "@/components/layout/scroll-container"
import { paperRows } from "@/features/catalog/paper-details"
import { sameNameLabels } from "@/features/catalog/same-name-labels"
import type { PaperSummary } from "@/features/catalog/types"
import PDFViewer from "@/features/pdf-viewer/PDFViewer"
import { useServerStatus } from "@/features/server-status/ServerStatusProvider"
import { recordOpenedFromList } from "@/lib/history-entry"
import { useBatchDownload } from "../hooks/useBatchDownload"
import { useEntranceDelay } from "../hooks/useEntranceDelay"
import { useOverlayHistory } from "../hooks/useOverlayHistory"
import { usePaperDownload } from "../hooks/usePaperDownload"
import { usePaperFilters } from "../hooks/usePaperFilters"
import { usePaperSelection } from "../hooks/usePaperSelection"
import { usePublicSubjectUrl } from "../hooks/usePublicSubjectUrl"
import { useSelectTutorial } from "../hooks/useSelectTutorial"
import { useViewMode } from "../hooks/useViewMode"
import BatchDownloadButton from "./BatchDownloadButton"
import BatchDownloadDialog from "./BatchDownloadDialog"
import EmptyPapers from "./EmptyPapers"
import PaperGrid from "./PaperGrid"
import PaperList from "./PaperList"
import PapersLoading from "./PapersLoading"
import PapersToolbar from "./PapersToolbar"

const ENTRANCE_DELAY_MS = 300
const UNKNOWN_SUBJECT_REDIRECT_MS = 1500

interface SubjectPapersViewProps {
  subject: string
  papers: PaperSummary[]
  isKnownSubject: boolean
}

export default function SubjectPapersView({
  subject,
  papers,
  isKnownSubject,
}: SubjectPapersViewProps) {
  const router = useRouter()
  const { isServerDown, recordFailure } = useServerStatus()
  const isEntering = useEntranceDelay(ENTRANCE_DELAY_MS)
  const { viewMode, setViewMode, toggleViewMode } = useViewMode()
  const { showTutorial, dismissTutorial } = useSelectTutorial()
  usePublicSubjectUrl(subject)
  const overlayHistory = useOverlayHistory()
  const { previewUrl, openOverlay, closeOverlay, showPreview } = overlayHistory
  const filtersState = usePaperFilters(papers, overlayHistory)
  const { filteredPapers, filters } = filtersState
  const labelsByUrl = useMemo(() => sameNameLabels(papers), [papers])
  const rowsByUrl = useMemo(() => paperRows(papers, labelsByUrl), [papers, labelsByUrl])
  const selection = usePaperSelection(filteredPapers)
  const { download, isDownloading } = usePaperDownload()
  const batch = useBatchDownload(selection.selectedList, filters, selection.deselectDownloaded)
  const closePreview = useCallback(() => closeOverlay("preview"), [closeOverlay])

  useEffect(() => {
    recordOpenedFromList(subject)
  }, [subject])

  useEffect(() => {
    scrollToTop()
  }, [])

  useEffect(() => {
    if (isKnownSubject) return

    toast.error(`Subject "${subject}" not found`, {
      description: "Redirecting to the subject list",
      duration: 4000,
    })
    const timer = setTimeout(() => router.replace("/papers"), UNKNOWN_SUBJECT_REDIRECT_MS)
    return () => clearTimeout(timer)
  }, [isKnownSubject, subject, router])

  if (isEntering) {
    return <PapersLoading />
  }

  if (!filteredPapers.length) {
    return <EmptyPapers subject={subject} totalCount={papers.length} filtersState={filtersState} />
  }

  const previewPaper = papers.find((paper) => paper.url === previewUrl)
  const previewIndex = filteredPapers.findIndex((paper) => paper.url === previewUrl)
  const hasPreviousPaper = previewIndex > 0
  const hasNextPaper = previewIndex >= 0 && previewIndex < filteredPapers.length - 1

  const openPreview = (paper: PaperSummary) => {
    if (isServerDown) {
      toast.error("Paper storage is currently unreachable. Preview is unavailable.")
      return
    }
    openOverlay("preview", paper.url)
  }

  const collectionProps = {
    papers: filteredPapers,
    labelsByUrl,
    rowsByUrl,
    isSelectMode: selection.isSelectMode,
    isSelected: selection.isSelected,
    onToggleSelected: selection.togglePaper,
    onPreview: openPreview,
    onDownload: download,
    isDownloading,
    isServerDown,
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
        onToggleViewMode={toggleViewMode}
        showTutorial={showTutorial}
        onDismissTutorial={dismissTutorial}
      />

      <FadeIn>
        {viewMode === "grid" ? (
          <PaperGrid {...collectionProps} />
        ) : (
          <PaperList {...collectionProps} />
        )}
      </FadeIn>

      {selection.isSelectMode && selection.selectedCount > 0 && (
        <BatchDownloadButton
          selectedCount={selection.selectedCount}
          disabled={isServerDown}
          onClick={batch.start}
        />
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
            label={labelsByUrl.get(previewPaper.url)}
            row={rowsByUrl.get(previewPaper.url)}
            onClose={closePreview}
            onFailure={recordFailure}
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
