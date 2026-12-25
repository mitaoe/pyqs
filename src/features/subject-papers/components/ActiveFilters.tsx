"use client"

import type { PaperFiltersState } from "../hooks/usePaperFilters"
import ClearFiltersButton from "./ClearFiltersButton"

interface ActiveFiltersProps {
  filtersState: PaperFiltersState
  canClear: boolean
}

export default function ActiveFilters({ filtersState, canClear }: ActiveFiltersProps) {
  const { filters, clearFilters } = filtersState

  return (
    <div className="mt-2 flex items-center justify-between gap-3">
      <span className="text-xs sm:text-sm text-content/80">{activeFilterNames(filters)}</span>
      {canClear && <ClearFiltersButton onClick={clearFilters} className="shrink-0" />}
    </div>
  )
}

function activeFilterNames({ years, examTypes }: PaperFiltersState["filters"]): string {
  return [...[...years].sort().reverse(), ...[...examTypes].sort().reverse()].join(" · ")
}
