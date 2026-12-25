import type { KeyboardEvent, MouseEvent, PointerEvent } from "react"
import type { DescribedPaper } from "@/features/catalog/types"

export interface PaperCollectionProps {
  papers: DescribedPaper[]
  isSelectMode: boolean
  isSelected: (url: string) => boolean
  onToggleSelected: (url: string) => void
  onPreview: (paper: DescribedPaper) => void
  onDownload: (paper: DescribedPaper) => void
  isDownloading: (paper: DescribedPaper) => boolean
}

const TAP_MAX_MOVE_PX = 8
const TAP_MAX_HOLD_MS = 500

let press = { x: 0, y: 0, time: 0 }

function recordPress({ clientX, clientY, timeStamp }: PointerEvent) {
  press = { x: clientX, y: clientY, time: timeStamp }
}

function isTap({ detail, clientX, clientY, timeStamp }: MouseEvent) {
  if (detail === 0) return true
  const moved = Math.hypot(clientX - press.x, clientY - press.y)
  return moved <= TAP_MAX_MOVE_PX && timeStamp - press.time <= TAP_MAX_HOLD_MS
}

const ACTIONS_MARGIN_PX = 8

function isNearActions(card: HTMLElement, { clientX, clientY }: MouseEvent) {
  const area = card.querySelector("[data-paper-actions]")!.getBoundingClientRect()
  return (
    clientX >= area.left - ACTIONS_MARGIN_PX &&
    clientX <= area.right + ACTIONS_MARGIN_PX &&
    clientY >= area.top - ACTIONS_MARGIN_PX &&
    clientY <= area.bottom + ACTIONS_MARGIN_PX
  )
}

function previewOnTapProps(preview: () => void) {
  return {
    onPointerDown: recordPress,
    onClick: (event: MouseEvent<HTMLElement>) => {
      if ((event.target as Element).closest("button") || !isTap(event)) return
      if (isNearActions(event.currentTarget, event)) return
      const button = event.currentTarget.querySelector<HTMLElement>('[aria-label="Preview"]')
      button?.focus({ preventScroll: true, focusVisible: false })
      preview()
    },
  }
}

export function selectableCardProps(
  paper: DescribedPaper,
  { isSelectMode, isSelected, onToggleSelected, onPreview }: PaperCollectionProps,
) {
  if (!isSelectMode) return previewOnTapProps(() => onPreview(paper))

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
