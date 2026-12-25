"use client"

import { useState, useSyncExternalStore } from "react"

export type ViewMode = "grid" | "list"

const MOBILE_BREAKPOINT_PX = 640

function subscribe(listener: () => void) {
  window.addEventListener("resize", listener)
  return () => window.removeEventListener("resize", listener)
}

export function useViewMode() {
  const isPhone = useSyncExternalStore(
    subscribe,
    () => window.innerWidth < MOBILE_BREAKPOINT_PX,
    () => false,
  )
  const [chosenViewMode, setViewMode] = useState<ViewMode | null>(null)
  const viewMode: ViewMode = chosenViewMode ?? (isPhone ? "list" : "grid")

  return { viewMode, setViewMode }
}
