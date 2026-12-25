"use client"

import { useSyncExternalStore } from "react"
import { wasOpenedFromList } from "@/lib/history-entry"

export type Overlay = "filters" | "preview" | "selection"

interface OverlayEntry {
  overlays: Overlay[]
  previewUrl?: string
}

const NO_OVERLAYS: OverlayEntry = { overlays: [] }
const listeners = new Set<() => void>()
let isGoingBack = false

const currentEntry = (): OverlayEntry => window.history.state?.overlayEntry ?? NO_OVERLAYS

function subscribe(listener: () => void) {
  const sync = () => {
    isGoingBack = false
    listener()
  }
  isGoingBack = false
  listeners.add(listener)
  window.addEventListener("popstate", sync)
  window.addEventListener("pageshow", sync)
  return () => {
    listeners.delete(listener)
    window.removeEventListener("popstate", sync)
    window.removeEventListener("pageshow", sync)
  }
}

function writeEntry(method: "pushState" | "replaceState", overlayEntry: OverlayEntry) {
  window.history[method]({ ...window.history.state, overlayEntry }, "")
  listeners.forEach((listener) => listener())
}

function openOverlay(overlay: Overlay, previewUrl?: string) {
  const { overlays } = currentEntry()
  if (isGoingBack || overlays.includes(overlay)) return
  writeEntry("pushState", { overlays: [...overlays, overlay], previewUrl })
}

function closeOverlay(overlay: Overlay) {
  const { overlays } = currentEntry()
  const depth = overlays.indexOf(overlay)
  if (isGoingBack || depth < 0) return
  isGoingBack = true
  window.history.go(depth - overlays.length)
}

function showPreview(previewUrl: string) {
  writeEntry("replaceState", { ...currentEntry(), previewUrl })
}

export function goBackToList(): boolean {
  const { pathname, search } = window.location
  if (pathname === "/papers" && !search) return true
  if (!wasOpenedFromList()) return false
  if (!isGoingBack) {
    isGoingBack = true
    window.history.go(-(currentEntry().overlays.length + 1))
  }
  return true
}

export function useOverlayHistory() {
  const { overlays, previewUrl } = useSyncExternalStore(subscribe, currentEntry, () => NO_OVERLAYS)

  return {
    isOpen: (overlay: Overlay) => overlays.includes(overlay),
    previewUrl: overlays.includes("preview") ? previewUrl : undefined,
    openOverlay,
    closeOverlay,
    showPreview,
  }
}

export type OverlayHistory = ReturnType<typeof useOverlayHistory>
