"use client"

import { CheckSquare, X } from "@phosphor-icons/react"

interface SelectModeControlProps {
  isSelectMode: boolean
  onToggle: () => void
}

export default function SelectModeControl({ isSelectMode, onToggle }: SelectModeControlProps) {
  return (
    <button
      onClick={onToggle}
      className={`p-2 sm:p-2.5 flex items-center gap-1.5 text-sm font-medium rounded-lg transition-colors ${
        isSelectMode ? "bg-fill text-white" : "bg-secondary text-content/80 hover:text-brand-text"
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
