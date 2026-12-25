import { DEFAULT_TIMEOUT_MS } from "@/lib/fetch-with-timeout"
import { getCacheManager } from "./pdf-cache/manager"
import type { DownloadablePaper } from "./types"

export interface LoadedPdf {
  blob: Blob
  serverFileName?: string
  saved: Promise<void>
}

export type LoadProgress = (received: number, total: number) => void

interface PendingLoad {
  result: Promise<LoadedPdf>
  controller: AbortController
  listeners: Set<LoadProgress>
  users: number
  keep?: { fileName: string; paper: DownloadablePaper }
}

interface LoadOptions {
  signal?: AbortSignal
  onProgress?: LoadProgress
}

const pending = new Map<string, PendingLoad>()

export function loadPdf(
  url: string,
  fileName: string,
  paper?: DownloadablePaper,
  { signal, onProgress }: LoadOptions = {},
): Promise<LoadedPdf> {
  const load = pending.get(url) ?? startLoad(url)
  if (paper) load.keep ??= { fileName, paper }
  load.users++
  if (onProgress) load.listeners.add(onProgress)

  signal?.addEventListener("abort", () => {
    if (onProgress) load.listeners.delete(onProgress)
    if (--load.users > 0 || pending.get(url) !== load) return
    pending.delete(url)
    load.controller.abort()
  })

  return load.result
}

function startLoad(url: string): PendingLoad {
  const controller = new AbortController()
  const listeners = new Set<LoadProgress>()
  const report: LoadProgress = (received, total) =>
    listeners.forEach((listener) => listener(received, total))

  const load = { controller, listeners, users: 0 } as PendingLoad
  load.result = readOrFetch(url, controller, report).then(({ blob, serverFileName, cached }) => ({
    blob,
    serverFileName,
    saved:
      !cached && load.keep
        ? save(url, blob, serverFileName ?? load.keep.fileName, load.keep.paper)
        : Promise.resolve(),
  }))
  pending.set(url, load)

  load.result
    .then(({ saved }) => saved)
    .catch(() => {})
    .finally(() => {
      if (pending.get(url) === load) pending.delete(url)
    })

  return load
}

async function readOrFetch(url: string, controller: AbortController, report: LoadProgress) {
  const cached = await getCacheManager().getPdf(url)
  if (cached) {
    const blob = new Blob([cached], { type: "application/pdf" })
    return { blob, serverFileName: undefined, cached: true }
  }

  return { ...(await fetchPdf(url, controller, report)), cached: false }
}

async function fetchPdf(url: string, controller: AbortController, report: LoadProgress) {
  let stall: ReturnType<typeof setTimeout> | undefined
  const expectMore = () => {
    clearTimeout(stall)
    stall = setTimeout(() => controller.abort(), DEFAULT_TIMEOUT_MS)
  }

  try {
    controller.signal.throwIfAborted()
    expectMore()
    const response = await fetch(url, { signal: controller.signal })

    if (!response.ok) {
      throw new Error("Download failed")
    }

    const serverFileName =
      response.headers.get("content-disposition")?.split("filename=")[1]?.replace(/["']/g, "") ||
      undefined
    const total = Number(response.headers.get("content-length")) || 0
    const reader = response.body!.getReader()
    const chunks: BlobPart[] = []
    let received = 0

    for (;;) {
      expectMore()
      const { done, value } = await reader.read()
      if (done) break
      chunks.push(value)
      received += value.length
      report(received, total)
    }

    return { blob: new Blob(chunks, { type: "application/pdf" }), serverFileName }
  } finally {
    clearTimeout(stall)
  }
}

async function save(url: string, blob: Blob, fileName: string, paper: DownloadablePaper) {
  try {
    await getCacheManager().storePdf(
      url,
      await blob.arrayBuffer(),
      fileName,
      paper.subject || "Unknown",
      paper.year || "Unknown",
    )
  } catch (cacheError) {
    console.warn("Failed to cache downloaded file:", cacheError)
  }
}
