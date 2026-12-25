"use client"

import type { PaperFiltersState } from "../hooks/usePaperFilters"

export default function ActiveFilters({ filtersState }: { filtersState: PaperFiltersState }) {
  const { filters, clearFilters } = filtersState

  return (
    <div className="mt-2 flex items-center justify-between gap-3">
      <span className="text-xs sm:text-sm text-content/80">{activeFilterNames(filters)}</span>
      <button
        onClick={clearFilters}
        className="shrink-0 text-xs bg-secondary text-content/80 hover:bg-brand/10 hover:text-brand px-2 py-1.5 rounded-md transition-colors"
      >
        Clear All Filters
      </button>
    </div>
  )
}

export function activeFilterNames({ years, examTypes }: PaperFiltersState["filters"]): string {
  return [...[...years].sort().reverse(), ...[...examTypes].sort().reverse()].join(" · ")
}
