"use client"

import { useState, useSyncExternalStore } from "react"

export type ViewMode = "grid" | "list" | "auto"

const MOBILE_BREAKPOINT_PX = 640

function subscribe(listener: () => void) {
  window.addEventListener("resize", listener)
  return () => window.removeEventListener("resize", listener)
}

export function useViewMode() {
  const isPhone = useSyncExternalStore(
    subscribe,
    () => window.innerWidth < MOBILE_BREAKPOINT_PX,
    () => undefined,
  )
  const [chosenViewMode, setChosenViewMode] = useState<ViewMode>()
  const widthViewMode: ViewMode = isPhone === undefined ? "auto" : isPhone ? "list" : "grid"
  const viewMode = chosenViewMode ?? widthViewMode
  const setViewMode = (mode: ViewMode) => {
    if (mode !== viewMode) setChosenViewMode(mode)
  }

  return { viewMode, chosenViewMode, setViewMode }
}
