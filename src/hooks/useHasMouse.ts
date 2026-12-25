"use client"

import { useSyncExternalStore } from "react"

const QUERY = "(any-hover: hover) and (any-pointer: fine)"

function subscribe(onChange: () => void) {
  const mouse = window.matchMedia(QUERY)
  mouse.addEventListener("change", onChange)
  return () => mouse.removeEventListener("change", onChange)
}

const getSnapshot = () => window.matchMedia(QUERY).matches
const getServerSnapshot = () => false

export function useHasMouse(): boolean {
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot)
}
