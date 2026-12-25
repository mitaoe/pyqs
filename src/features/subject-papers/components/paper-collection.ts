import type { PaperSummary } from "@/features/catalog/types"

export interface PaperCollectionProps {
  papers: PaperSummary[]
  isSelectMode: boolean
  isSelected: (url: string) => boolean
  onToggleSelected: (url: string) => void
  onPreview: (paper: PaperSummary) => void
  onDownload: (paper: PaperSummary) => void
  isDownloading: (paper: PaperSummary) => boolean
  isServerDown: boolean
}
