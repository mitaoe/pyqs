"use client"

import { useLayoutEffect, useState } from "react"
import { scrollContainer, scrollToTop } from "@/components/layout/scroll-container"
import { useIsHydrated } from "@/hooks/useIsHydrated"
import { ensureEntryId, readEntryValue, showRestored, writeEntryValue } from "@/lib/history-entry"

const VISIT = "paperPlace"

export function useKeptPlace() {
  const isHydrated = useIsHydrated()
  const [arrivedByNavigation] = useState(isHydrated)

  useLayoutEffect(() => {
    const container = scrollContainer()
    if (!isHydrated || !container) return

    const lastPlace = readEntryValue<number>(VISIT)
    const visit = ensureEntryId(VISIT)
    const savePlace = () => writeEntryValue(VISIT, visit, container.scrollTop)

    container.addEventListener("scroll", savePlace, { passive: true })
    if (lastPlace) container.scrollTop = lastPlace
    else if (arrivedByNavigation) scrollToTop()
    showRestored()
    return () => container.removeEventListener("scroll", savePlace)
  }, [isHydrated, arrivedByNavigation])
}
