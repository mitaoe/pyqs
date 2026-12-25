"use client"

import { CheckSquare, X } from "@phosphor-icons/react"

interface SelectModeControlProps {
  isSelectMode: boolean
  onToggle: () => void
  buttonClassName: string
}

export default function SelectModeControl({
  isSelectMode,
  onToggle,
  buttonClassName,
}: SelectModeControlProps) {
  return (
    <button
      onClick={onToggle}
      className={`${buttonClassName} flex items-center gap-1.5 text-sm font-medium rounded-lg transition-colors ${
        isSelectMode ? "bg-blue-600 text-white" : "bg-secondary text-content/80 hover:text-brand"
      }`}
      aria-label={isSelectMode ? "Exit selection mode" : "Enter selection mode"}
    >
      {isSelectMode ? (
        <X size={16} weight="bold" />
      ) : (
        <>
          <CheckSquare size={16} weight="bold" />
          <span className="leading-4">Select</span>
        </>
      )}
    </button>
  )
}
