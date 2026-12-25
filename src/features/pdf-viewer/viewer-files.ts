const VIEWER_ROOT = `/pdfjs/${process.env.NEXT_PUBLIC_PDFJS_VERSION}`
const REFRESH_TIMEOUT_MS = 30000

export const VIEWER_URL = `${VIEWER_ROOT}/web/viewer.html?file=`

const VIEWER_FILES = [
  VIEWER_URL,
  ...[
    "web/viewer.mjs",
    "web/viewer.css",
    "web/locale/locale.json",
    "web/locale/en-US/viewer.ftl",
    "build/pdf.mjs",
    "build/pdf.worker.mjs",
  ].map((file) => `${VIEWER_ROOT}/${file}`),
]

export function refreshViewerFiles() {
  const signal = AbortSignal.timeout(REFRESH_TIMEOUT_MS)

  return Promise.allSettled(
    VIEWER_FILES.map(async (url) => (await fetch(url, { cache: "reload", signal })).blob()),
  )
}
