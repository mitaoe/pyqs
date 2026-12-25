import { CheckSquare, Download, Eye, Square } from "@phosphor-icons/react"
import { buttonLook } from "@/components/button"
import type { DescribedPaper } from "@/features/catalog/types"
import type { PaperCollectionProps } from "./paper-collection"

interface PaperTitleProps {
  paper: DescribedPaper
  className: string
  noteClassName?: string
}

export function PaperTitle({ paper, className, noteClassName = "" }: PaperTitleProps) {
  return (
    <>
      <h3
        className={`text-sm sm:text-base font-medium text-content max-sm:wrap-anywhere ${className}`}
      >
        <span className="sm:hidden">{paper.row.summary}</span>
        <span className="max-sm:hidden">{paper.fileName}</span>
      </h3>
      {paper.row.fileName && (
        <p className={`sm:hidden text-xs text-content/70 wrap-anywhere ${noteClassName}`}>
          {paper.row.fileName}
        </p>
      )}
    </>
  )
}

export function SelectionBox({ selected, className }: { selected: boolean; className?: string }) {
  return (
    <div
      className={`w-5 h-5 rounded-sm flex items-center justify-center transition-colors duration-200 ${
        selected ? "bg-fill text-white" : "bg-primary/40 text-content/80"
      } ${className ?? ""}`}
    >
      {selected ? <CheckSquare size={14} weight="fill" /> : <Square size={14} weight="regular" />}
    </div>
  )
}

interface PaperActionsProps {
  paper: DescribedPaper
  collection: PaperCollectionProps
  layout: "card" | "row"
}

export function PaperActions({ paper, collection, layout }: PaperActionsProps) {
  const { onPreview, onDownload, isDownloading, isServerDown } = collection
  const isCard = layout === "card"
  const size = isCard ? "flex-1 justify-center" : ""
  const labelClassName = isCard ? undefined : "hidden sm:inline"
  const shape =
    "flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium transition-colors duration-200"

  return (
    <div className={isCard ? "mt-auto flex gap-2" : "flex gap-2 shrink-0"}>
      <button
        onClick={(e) => {
          e.stopPropagation()
          onPreview(paper)
        }}
        disabled={isServerDown}
        aria-label="Preview"
        className={`${size} ${shape} ${buttonLook.quiet}`}
      >
        <Eye size={16} weight="duotone" />
        <span className={labelClassName}>Preview</span>
      </button>
      <button
        onClick={(e) => {
          e.stopPropagation()
          onDownload(paper)
        }}
        disabled={isDownloading(paper) || isServerDown}
        aria-label="Download"
        className={`${size} ${shape} ${buttonLook.filled}`}
      >
        <Download
          size={16}
          weight="duotone"
          className={isDownloading(paper) ? "animate-spin" : ""}
        />
        <span className={labelClassName}>Download</span>
      </button>
    </div>
  )
}
