import type { KeyboardEvent } from "react"
import type { PaperRow } from "@/features/catalog/paper-details"
import type { PaperSummary } from "@/features/catalog/types"

export interface PaperCollectionProps {
  papers: PaperSummary[]
  labelsByUrl: Map<string, string>
  rowsByUrl: Map<string, PaperRow>
  isSelectMode: boolean
  isSelected: (url: string) => boolean
  onToggleSelected: (url: string) => void
  onPreview: (paper: PaperSummary) => void
  onDownload: (paper: PaperSummary) => void
  isDownloading: (paper: PaperSummary) => boolean
  isServerDown: boolean
}

export function selectableCardProps(
  paper: PaperSummary,
  { isSelectMode, isSelected, onToggleSelected, labelsByUrl }: PaperCollectionProps,
) {
  if (!isSelectMode) return {}

  const label = labelsByUrl.get(paper.url)

  return {
    role: "checkbox",
    tabIndex: 0,
    "aria-checked": isSelected(paper.url),
    "aria-label": label ? `${label}: ${paper.fileName}` : paper.fileName,
    onClick: () => onToggleSelected(paper.url),
    onKeyDown: (event: KeyboardEvent) => {
      if (event.key !== " ") return
      event.preventDefault()
      if (!event.repeat) onToggleSelected(paper.url)
    },
  }
}
