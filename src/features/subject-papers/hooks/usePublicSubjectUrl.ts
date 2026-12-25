"use client"

import { useEffect } from "react"
import { subjectHref } from "@/features/catalog/subjects"

export function usePublicSubjectUrl(subject: string) {
  useEffect(() => {
    const { pathname, search, hash } = window.location
    if (pathname === "/papers" || subject.includes("/")) return

    const otherParams = new URLSearchParams(search)
    otherParams.delete("subject")
    const extra = otherParams.toString()
    const url = `${subjectHref(subject)}${extra ? `&${extra}` : ""}${hash}`
    const routerState = window.history.state
    window.history.replaceState(null, "", url)
    if (!window.history.state) window.history.replaceState(routerState, "", url)
  }, [subject])
}
