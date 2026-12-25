"use client"

import { useEffect } from "react"
import { subjectHref } from "@/features/catalog/subjects"
import { replaceUrl } from "@/lib/history-entry"

export function usePublicSubjectUrl(subject: string) {
  useEffect(() => {
    const { pathname, search, hash } = window.location
    if (pathname === "/papers" || subject.includes("/")) return

    const otherParams = new URLSearchParams(search)
    otherParams.delete("subject")
    const extra = otherParams.toString()
    const url = `${subjectHref(subject)}${extra ? `&${extra}` : ""}${hash}`
    replaceUrl(url)
  }, [subject])
}
