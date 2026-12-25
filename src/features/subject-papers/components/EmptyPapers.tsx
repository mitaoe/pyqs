"use client"

import Image from "next/image"
import type { PaperFiltersState } from "../hooks/usePaperFilters"
import ClearFiltersButton from "./ClearFiltersButton"
import PapersToolbar from "./PapersToolbar"

interface EmptyPapersProps {
  subject: string
  totalCount: number
  filtersState: PaperFiltersState
}

export default function EmptyPapers({ subject, totalCount, filtersState }: EmptyPapersProps) {
  return (
    <div className="container mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 relative">
      <PapersToolbar
        subject={subject}
        paperCount={0}
        totalCount={totalCount}
        filtersState={filtersState}
      />

      <div className="flex flex-col items-center justify-center mt-8 sm:mt-12">
        <Image
          src="/images/not-found.png"
          alt="No papers found"
          width={256}
          height={256}
          className="w-48 sm:w-64 h-auto mb-6"
        />
        <h3 className="text-lg sm:text-xl font-semibold mb-2 text-center">No papers found</h3>
        <p className="text-content/60 mb-4 text-sm sm:text-base text-center max-w-md">
          {filtersState.isAnyFilterActive
            ? "No papers match the current filters."
            : `We couldn't find any papers for ${subject || "this subject"}. Please try another subject.`}
        </p>
        {filtersState.isAnyFilterActive && (
          <ClearFiltersButton onClick={filtersState.clearFilters} isLarge />
        )}
      </div>
    </div>
  )
}
