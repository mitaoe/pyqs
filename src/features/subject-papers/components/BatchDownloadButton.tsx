"use client"

import { Download, FileZip } from "@phosphor-icons/react"
import { MAX_BATCH_PAPERS } from "@/features/downloads/batch-download"

interface BatchDownloadButtonProps {
  selectedCount: number
  disabled: boolean
  onClick: () => void
}

export default function BatchDownloadButton({
  selectedCount,
  disabled,
  onClick,
}: BatchDownloadButtonProps) {
  return (
    <div className="fixed bottom-6 left-1/2 transform -translate-x-1/2 z-40">
      <button
        onClick={onClick}
        disabled={disabled}
        className="bg-blue-600 text-white px-4 py-3 sm:px-6 sm:py-3.5 rounded-xl whitespace-nowrap shadow-xl backdrop-blur-xs transition-colors duration-200 hover:bg-blue-700 focus:outline-hidden focus:ring-2 focus:ring-brand/50 flex items-center gap-2 border border-brand/30 disabled:opacity-50 disabled:cursor-not-allowed"
      >
        {selectedCount === 1 ? (
          <Download size={20} weight="duotone" />
        ) : (
          <FileZip size={20} weight="duotone" />
        )}
        <span>
          Download {selectedCount > MAX_BATCH_PAPERS && `${MAX_BATCH_PAPERS} of `}
          {selectedCount} {selectedCount === 1 ? "Paper" : "Papers"}
        </span>
      </button>
    </div>
  )
}
