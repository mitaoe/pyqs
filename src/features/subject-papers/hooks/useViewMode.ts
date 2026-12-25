"use client"

import { useEffect, useMemo, useState, useSyncExternalStore } from "react"
import { useIsHydrated } from "@/hooks/useIsHydrated"
import { ensureEntryId, readEntryValue, writeEntryValue } from "@/lib/history-entry"

export type ViewMode = "grid" | "list" | "auto"

const MOBILE_BREAKPOINT_PX = 640
const VISIT = "paperView"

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
  const isHydrated = useIsHydrated()
  const savedViewMode = useMemo(
    () => (isHydrated ? readEntryValue<ViewMode>(VISIT) : undefined),
    [isHydrated],
  )
  const [changedViewMode, setChangedViewMode] = useState<ViewMode>()
  const widthViewMode: ViewMode = isPhone === undefined ? "auto" : isPhone ? "list" : "grid"
  const viewMode = changedViewMode ?? savedViewMode ?? widthViewMode

  useEffect(() => {
    ensureEntryId(VISIT)
  }, [])

  const setViewMode = (mode: ViewMode) => {
    if (mode === viewMode) return
    writeEntryValue(VISIT, ensureEntryId(VISIT), mode)
    setChangedViewMode(mode)
  }

  return { viewMode, changedViewMode, setViewMode }
}
