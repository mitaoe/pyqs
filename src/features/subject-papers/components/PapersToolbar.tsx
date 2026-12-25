"use client"

import { CheckSquare, GridFour, List, Square } from "@phosphor-icons/react"
import type { PaperFiltersState } from "../hooks/usePaperFilters"
import type { PaperSelectionState } from "../hooks/usePaperSelection"
import type { ViewMode } from "../hooks/useViewMode"
import ActiveFilters from "./ActiveFilters"
import BackToSubjectsButton from "./BackToSubjectsButton"
import FilterControl from "./FilterControl"
import SelectModeControl from "./SelectModeControl"

interface PapersToolbarProps {
  subject: string
  paperCount: number
  totalCount: number
  filtersState: PaperFiltersState
  selection?: PaperSelectionState
  viewMode?: ViewMode
  onViewModeChange?: (mode: ViewMode) => void
}

export default function PapersToolbar({
  subject,
  paperCount,
  totalCount,
  filtersState,
  selection,
  viewMode,
  onViewModeChange,
}: PapersToolbarProps) {
  return (
    <div className="sticky top-0 z-20 bg-primary/80 backdrop-blur-md px-4 sm:px-5 py-3 sm:py-4 rounded-xl flex flex-col mb-6 sm:mb-8 shadow-xs border border-accent/50">
      <div className="grid grid-cols-[1fr_auto] sm:grid-cols-[60%_1fr] items-center gap-y-2 sm:gap-y-3">
        <div className="col-span-2 sm:col-span-1 max-w-[80%] sm:max-w-full flex items-center gap-3 sm:gap-4">
          <BackToSubjectsButton />
          <h2 className="text-lg sm:text-2xl font-bold text-content max-sm:wrap-anywhere sm:truncate">
            {subject}
          </h2>

          {selection?.isSelectMode && selection.selectedCount > 0 && (
            <span className="ml-2 text-xs bg-fill text-white font-medium rounded-full px-2.5 py-1 shadow-xs">
              {selection.selectedCount}
            </span>
          )}
        </div>

        <div className="col-start-2 row-start-2 sm:row-start-1 justify-self-end flex items-center gap-2 sm:gap-3 relative">
          {selection && (
            <SelectModeControl
              isSelectMode={selection.isSelectMode}
              onToggle={selection.toggleSelectMode}
            />
          )}
          <FilterControl filtersState={filtersState} />
          {viewMode && (
            <button
              onClick={() => onViewModeChange?.(viewMode === "grid" ? "list" : "grid")}
              className="sm:hidden p-2 rounded-lg bg-secondary text-content/80 transition-colors hover:text-brand"
              aria-label="Toggle view mode"
            >
              {viewMode === "grid" ? (
                <List size={16} weight="bold" />
              ) : (
                <GridFour size={16} weight="bold" />
              )}
            </button>
          )}
        </div>

        <div className="col-start-1 row-start-2 flex items-center">
          {selection?.isSelectMode ? (
            <button
              onClick={selection.toggleAll}
              className="text-sm text-content/80 hover:text-brand-text flex items-center gap-1.5 py-1"
            >
              {selection.allSelected ? (
                <>
                  <Square size={15} weight="bold" />
                  <span>Deselect All</span>
                </>
              ) : (
                <>
                  <CheckSquare size={15} weight="bold" />
                  <span>Select All</span>
                </>
              )}
            </button>
          ) : (
            <span className="text-xs sm:text-sm text-content/80">
              {filtersState.isAnyFilterActive ? `${paperCount} of ${totalCount}` : paperCount}{" "}
              papers
            </span>
          )}
        </div>

        {viewMode && (
          <div className="hidden sm:flex col-start-2 row-start-2 justify-self-end items-center p-1 bg-secondary rounded-lg space-x-1">
            <button
              onClick={() => onViewModeChange?.("grid")}
              className={`p-1.5 rounded-md transition-colors ${
                viewMode !== "list" ? "bg-fill text-white" : "text-content/80 hover:text-brand"
              }`}
              aria-label="Grid view"
            >
              <GridFour size={18} weight={viewMode !== "list" ? "fill" : "regular"} />
            </button>
            <button
              onClick={() => onViewModeChange?.("list")}
              className={`p-1.5 rounded-md transition-colors ${
                viewMode === "list" ? "bg-fill text-white" : "text-content/80 hover:text-brand"
              }`}
              aria-label="List view"
            >
              <List size={18} weight={viewMode === "list" ? "fill" : "regular"} />
            </button>
          </div>
        )}
      </div>

      {filtersState.isAnyFilterActive && (
        <ActiveFilters filtersState={filtersState} canClear={paperCount > 0} />
      )}
    </div>
  )
}
