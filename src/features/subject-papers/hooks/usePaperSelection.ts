"use client"

import { useMemo, useState } from "react"
import type { PaperSummary } from "@/features/catalog/types"

export function usePaperSelection(visiblePapers: PaperSummary[]) {
  const [selectedPapers, setSelectedPapers] = useState<Record<string, boolean>>({})
  const [isSelectMode, setIsSelectMode] = useState(false)

  const selectedCount = useMemo(
    () => Object.values(selectedPapers).filter(Boolean).length,
    [selectedPapers],
  )

  const selectedList = useMemo(
    () => visiblePapers.filter((paper) => selectedPapers[paper.url]),
    [visiblePapers, selectedPapers],
  )

  const [lastVisiblePapers, setLastVisiblePapers] = useState(visiblePapers)
  if (visiblePapers !== lastVisiblePapers) {
    setLastVisiblePapers(visiblePapers)

    if (isSelectMode) {
      const stillVisible: Record<string, boolean> = {}
      visiblePapers.forEach((paper) => {
        if (selectedPapers[paper.url]) stillVisible[paper.url] = true
      })
      if (Object.keys(stillVisible).length !== Object.keys(selectedPapers).length) {
        setSelectedPapers(stillVisible)
      }
    }
  }

  const toggleSelectMode = () => {
    setIsSelectMode((prev) => !prev)
    if (isSelectMode) setSelectedPapers({})
  }

  const togglePaper = (url: string) => {
    setSelectedPapers((prev) => ({ ...prev, [url]: !prev[url] }))
  }

  const allSelected = selectedCount === visiblePapers.length && visiblePapers.length > 0

  const toggleAll = () => {
    if (selectedCount === visiblePapers.length) {
      setSelectedPapers({})
    } else {
      const everything: Record<string, boolean> = {}
      visiblePapers.forEach((paper) => {
        everything[paper.url] = true
      })
      setSelectedPapers(everything)
    }
  }

  const deselectDownloaded = (downloaded: PaperSummary[]) => {
    const remaining = { ...selectedPapers }
    downloaded.forEach((paper) => delete remaining[paper.url])
    setSelectedPapers(remaining)
    if (!Object.values(remaining).some(Boolean)) setIsSelectMode(false)
  }

  return {
    isSelectMode,
    isSelected: (url: string) => Boolean(selectedPapers[url]),
    selectedCount,
    selectedList,
    allSelected,
    toggleSelectMode,
    togglePaper,
    toggleAll,
    deselectDownloaded,
  }
}

export type PaperSelectionState = ReturnType<typeof usePaperSelection>
