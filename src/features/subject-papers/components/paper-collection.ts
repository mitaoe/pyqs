import type { KeyboardEvent } from "react"
import type { DescribedPaper } from "@/features/catalog/types"

export interface PaperCollectionProps {
  papers: DescribedPaper[]
  isSelectMode: boolean
  isSelected: (url: string) => boolean
  onToggleSelected: (url: string) => void
  onPreview: (paper: DescribedPaper) => void
  onDownload: (paper: DescribedPaper) => void
  isDownloading: (paper: DescribedPaper) => boolean
  isServerDown: boolean
}

export function selectableCardProps(
  paper: DescribedPaper,
  { isSelectMode, isSelected, onToggleSelected }: PaperCollectionProps,
) {
  if (!isSelectMode) return {}

  return {
    role: "checkbox",
    tabIndex: 0,
    "aria-checked": isSelected(paper.url),
    "aria-label": paper.label ? `${paper.label}: ${paper.fileName}` : paper.fileName,
    onClick: () => onToggleSelected(paper.url),
    onKeyDown: (event: KeyboardEvent) => {
      if (event.key !== " ") return
      event.preventDefault()
      if (!event.repeat) onToggleSelected(paper.url)
    },
  }
}
