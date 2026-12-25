import { useEffect, useRef, useState } from "react"
import { loadPdf } from "@/features/downloads/load-pdf"
import { getCacheManager } from "@/features/downloads/pdf-cache/manager"
import type { PaperSummary } from "@/features/catalog/types"
import { refreshViewerFiles } from "./viewer-files"

const STALL_TIMEOUT_MS = 20000
const VIEWER_TIMEOUT_MS = 60000

interface PdfViewerApp {
  initializedPromise: Promise<void>
  open: (source: { url: string; originalUrl: string }) => Promise<void>
  pdfLoadingTask?: { onPassword: ((...args: unknown[]) => void) | null }
}

interface PdfViewerWindow extends Window {
  PDFViewerApplication?: PdfViewerApp
  PDFViewerApplicationOptions?: { set: (name: string, value: boolean) => void }
}

interface PreviewState {
  key: string
  file?: { blob: Blob; fileName: string; objectUrl: string; saved: Promise<void> }
  received?: number
  total?: number
  viewer?: PdfViewerWindow
  opened?: boolean
  failed?: boolean
  viewerFailed?: boolean
  refreshing?: boolean
}

function openInViewer(
  app: PdfViewerApp,
  source: { url: string; originalUrl: string },
  onPasswordAsked: () => void,
) {
  const opening = app.open(source)
  const task = app.pdfLoadingTask
  const askPassword = task?.onPassword
  if (task && askPassword) {
    task.onPassword = (...args) => {
      onPasswordAsked()
      askPassword(...args)
    }
  }
  return opening
}

export function usePreviewDocument(paper: PaperSummary, onFailure?: () => void) {
  const [retry, setRetry] = useState({ url: paper.url, attempt: 0 })
  const attempt = retry.url === paper.url ? retry.attempt : 0
  const key = `${paper.url}#${attempt}`
  const [state, setState] = useState<PreviewState>({ key })
  if (state.key !== key) setState({ key })
  const current: PreviewState = state.key === key ? state : { key }
  const { file, received, total, viewer, opened, failed, viewerFailed, refreshing } = current
  const abortRef = useRef<AbortController>(null)
  const paperRef = useRef(paper)

  const update = (forKey: string, patch: Partial<PreviewState>) =>
    setState((previous) => (previous.key === forKey ? { ...previous, ...patch } : previous))

  useEffect(() => {
    paperRef.current = paper
  }, [paper])

  useEffect(() => {
    const configure = (event: Event) => {
      const options = (event as CustomEvent<{ source: PdfViewerWindow }>).detail.source
        .PDFViewerApplicationOptions
      options?.set("disablePreferences", true)
      options?.set("enableScripting", false)
    }
    document.addEventListener("webviewerloaded", configure)
    return () => document.removeEventListener("webviewerloaded", configure)
  }, [])

  useEffect(() => {
    const controller = new AbortController()
    const { signal } = controller
    const { url, fileName } = paperRef.current
    let objectUrl: string | undefined
    abortRef.current = controller

    loadPdf(url, fileName, paperRef.current, {
      signal,
      onProgress: (received, total) => update(key, { received, total }),
    }).then(
      ({ blob, serverFileName, saved }) => {
        if (signal.aborted) return
        objectUrl = URL.createObjectURL(blob)
        const name = serverFileName ?? fileName
        update(key, { file: { blob, fileName: name, objectUrl, saved } })
      },
      () => {
        if (signal.aborted) return
        update(key, { failed: true })
        onFailure?.()
      },
    )

    return () => {
      controller.abort()
      abortRef.current = null
      if (objectUrl) URL.revokeObjectURL(objectUrl)
    }
  }, [key, onFailure])

  useEffect(() => {
    if (opened || failed) return

    const timer = setTimeout(
      () => {
        abortRef.current?.abort()
        update(key, { failed: true, viewerFailed: Boolean(file) })
        onFailure?.()
      },
      file ? VIEWER_TIMEOUT_MS : STALL_TIMEOUT_MS,
    )

    return () => clearTimeout(timer)
  }, [key, file, received, viewer, opened, failed, onFailure])

  useEffect(() => {
    const app = viewer?.PDFViewerApplication
    if (!file || !app) return

    let cancelled = false
    const { url } = paperRef.current
    const show = async () => {
      await app.initializedPromise
      if (cancelled) return
      await openInViewer(app, { url: file.objectUrl, originalUrl: url }, () =>
        update(key, { opened: true }),
      )
    }
    show().then(
      () => {
        if (!cancelled) update(key, { opened: true })
      },
      async (error: Error) => {
        console.warn("The viewer could not open the paper:", error)
        if (error.name === "InvalidPDFException") {
          await file.saved
          await getCacheManager().removePdf(url)
        }
        const viewerFailed = error.message.includes("fake worker")
        if (!cancelled) update(key, { failed: true, viewerFailed })
      },
    )

    return () => {
      cancelled = true
    }
  }, [key, file, viewer])

  return {
    key,
    file,
    received,
    total,
    failed: !!failed && !refreshing,
    isLoading: refreshing || (!opened && !failed),
    onViewerLoad: (frame: HTMLIFrameElement) => {
      const loaded = frame.contentWindow as PdfViewerWindow | null
      if (loaded?.PDFViewerApplication) return update(key, { viewer: loaded })
      abortRef.current?.abort()
      update(key, { failed: true, viewerFailed: true })
    },
    retry: async () => {
      if (viewerFailed) {
        const preview = abortRef.current
        update(key, { refreshing: true })
        await refreshViewerFiles()
        if (abortRef.current !== preview) return
      }
      setRetry({ url: paper.url, attempt: attempt + 1 })
    },
  }
}
