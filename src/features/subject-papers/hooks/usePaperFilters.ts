"use client"

import { useEffect, useMemo, useState } from "react"
import {
  EMPTY_FILTERS,
  EXAM_TYPE_OPTIONS,
  filterPapers,
  hasActiveFilters,
  toggleFilterValue,
  yearOptions,
  type PaperFilters,
} from "@/features/catalog/papers"
import type { PaperSummary } from "@/features/catalog/types"
import { useIsHydrated } from "@/hooks/useIsHydrated"
import { ensureEntryId, readEntryValue, writeEntryValue } from "@/lib/history-entry"
import type { OverlayHistory } from "./useOverlayHistory"

export interface FilterOptions {
  years: string[]
  examTypes: string[]
}

const VISIT = "paperVisit"

export function usePaperFilters<T extends PaperSummary>(
  papers: T[],
  { isOpen, openOverlay, closeOverlay }: OverlayHistory,
) {
  const isHydrated = useIsHydrated()
  const savedFilters = useMemo(
    () => (isHydrated ? readEntryValue<PaperFilters>(VISIT) : undefined),
    [isHydrated],
  )
  const [changedFilters, setFilters] = useState<PaperFilters>()
  const filters = changedFilters ?? savedFilters ?? EMPTY_FILTERS
  const showFilters = isOpen("filters")

  const filteredPapers = useMemo(() => filterPapers(papers, filters), [papers, filters])

  const options = useMemo<FilterOptions>(
    () => ({ years: yearOptions(papers), examTypes: [...EXAM_TYPE_OPTIONS] }),
    [papers],
  )

  useEffect(() => {
    ensureEntryId(VISIT)
  }, [])

  const updateFilters = (next: PaperFilters) => {
    writeEntryValue(VISIT, ensureEntryId(VISIT), next)
    setFilters(next)
  }

  useEffect(() => {
    if (!showFilters) return

    const closeOnOutsideClick = (event: MouseEvent) => {
      if (!event.isTrusted || (event.target as Element).closest("[data-filter-control]")) return
      event.preventDefault()
      event.stopPropagation()
      closeOverlay("filters")
    }
    document.addEventListener("click", closeOnOutsideClick, true)
    return () => document.removeEventListener("click", closeOnOutsideClick, true)
  }, [showFilters, closeOverlay])

  return {
    filters,
    filteredPapers,
    options,
    isAnyFilterActive: hasActiveFilters(filters),
    showFilters,
    toggleShowFilters: () => (showFilters ? closeOverlay : openOverlay)("filters"),
    closeFilters: () => closeOverlay("filters"),
    toggleFilter: (key: keyof PaperFilters, value: string) =>
      updateFilters(toggleFilterValue(filters, key, value)),
    clearFilters: () => updateFilters(EMPTY_FILTERS),
  }
}

export type PaperFiltersState = ReturnType<typeof usePaperFilters>
