import { readFile } from "node:fs/promises"
import type { Page } from "@playwright/test"
import { expect, openSubject, paperCards, PDF_BYTES, test } from "./fixtures"

const previewButton = (page: Page, index = 0) =>
  paperCards(page).nth(index).getByRole("button", { name: "Preview" })
const dialog = (page: Page) => page.getByRole("dialog")
const drawnPage = (page: Page) => page.frameLocator("[role=dialog] iframe").locator(".page canvas")
const paperRequests = (requests: string[]) => requests.filter((url) => url.endsWith(".pdf"))

declare global {
  interface Window {
    viewerFetches?: string[]
    viewerFilesRead?: number
    releaseViewerFetches?: () => void
  }
}

async function recordViewerFetches(page: Page, { hold = false } = {}) {
  await page.addInitScript((hold) => {
    const realFetch = window.fetch.bind(window)
    const released = new Promise<void>((resolve) => {
      window.releaseViewerFetches = resolve
    })
    window.viewerFetches = []
    window.viewerFilesRead = 0
    window.fetch = async (input, init) => {
      const { pathname } = new URL(
        String(input instanceof Request ? input.url : input),
        location.href,
      )
      if (!pathname.startsWith("/pdfjs/")) return realFetch(input, init)
      window.viewerFetches!.push(`${pathname.split("/").pop()} ${init?.cache}`)
      if (hold) await released
      const response = await realFetch(input, init)
      const read = response.blob.bind(response)
      response.blob = () => read().finally(() => window.viewerFilesRead!++)
      return response
    }
  }, hold)
}

const viewerFetches = (page: Page) => page.evaluate(() => window.viewerFetches!)

async function downloadFromPreview(page: Page) {
  const download = page.waitForEvent("download")
  await dialog(page).getByRole("button", { name: "Download paper" }).click()
  return readFile((await (await download).path())!)
}

async function savedPapers(page: Page) {
  return page.evaluate(
    () =>
      new Promise<number>((resolve) => {
        const open = indexedDB.open("mitaoe-pyqs-cache", 1)
        open.onsuccess = () => {
          const count = open.result.transaction("pdfs").objectStore("pdfs").count()
          count.onsuccess = () => resolve(count.result)
        }
      }),
  )
}

test("preview and download share one fetch of the paper", async ({ page, storage }) => {
  await openSubject(page)
  await previewButton(page).click()
  await expect(drawnPage(page)).toBeVisible()

  expect(await downloadFromPreview(page)).toEqual(PDF_BYTES)
  await expect(dialog(page).getByRole("link", { name: "Open paper in a new tab" })).toHaveAttribute(
    "href",
    storage.requests.find((url) => url.endsWith(".pdf"))!,
  )
  expect(paperRequests(storage.requests)).toHaveLength(1)

  await page.keyboard.press("Escape")
  await expect(dialog(page)).toHaveCount(0)
})

test("a paper saved on the device previews without the network", async ({ page, storage }) => {
  await openSubject(page)
  await previewButton(page).click()
  await expect(drawnPage(page)).toBeVisible()
  await expect.poll(() => savedPapers(page)).toBe(1)

  await page.reload()
  await expect(drawnPage(page)).toBeVisible()

  expect(paperRequests(storage.requests)).toHaveLength(1)
})

test("the preview shows how much has arrived and Download joins that fetch", async ({ page }) => {
  await page.addInitScript((pdf) => {
    const realFetch = window.fetch.bind(window)
    const state = window as unknown as { paperFetches: number; finishPaper: () => void }
    state.paperFetches = 0
    window.fetch = async (input, init) => {
      if (!String(input).endsWith(".pdf")) return realFetch(input, init)
      state.paperFetches++
      const bytes = new Uint8Array(2 * 1024 * 1024).fill(32)
      bytes.set(new TextEncoder().encode(pdf))
      const body = new ReadableStream({
        start(controller) {
          controller.enqueue(bytes.slice(0, 1.2 * 1024 * 1024))
          state.finishPaper = () => {
            controller.enqueue(bytes.slice(1.2 * 1024 * 1024))
            controller.close()
          }
        },
      })
      return new Response(body, { headers: { "content-length": String(bytes.length) } })
    }
  }, PDF_BYTES.toString())
  await openSubject(page)
  await previewButton(page).click()
  await expect(dialog(page).getByText("1.2 of 2.0 MB")).toBeVisible()

  const download = page.waitForEvent("download")
  await dialog(page).getByRole("button", { name: "Download paper" }).click()
  await page.evaluate(() => (window as unknown as { finishPaper: () => void }).finishPaper())
  await download

  await expect(drawnPage(page)).toBeVisible()
  expect(
    await page.evaluate(() => (window as unknown as { paperFetches: number }).paperFetches),
  ).toBe(1)
})

test("a failed preview says so and Try again fetches the paper", async ({ page, storage }) => {
  await openSubject(page)
  storage.isUp = false
  await previewButton(page).click()
  await expect(dialog(page).getByText("This paper could not be loaded")).toBeVisible()

  storage.isUp = true
  await dialog(page).getByRole("button", { name: "Try again" }).click()

  await expect(drawnPage(page)).toBeVisible()
  await expect(dialog(page).getByText("This paper could not be loaded")).toHaveCount(0)
})

test("stepping past a loading paper cancels it and shows only the next one", async ({ page }) => {
  await openSubject(page)
  const second = await paperCards(page).nth(1).getAttribute("data-paper-file")
  let held = 0
  await page.route(
    (url) => url.pathname.endsWith(".pdf"),
    (route) => (held++ === 0 ? undefined : route.fallback()),
  )
  const cancelled: string[] = []
  page.on("requestfailed", (request) => cancelled.push(request.url()))

  await previewButton(page).click()
  await expect.poll(() => held).toBe(1)
  const entries = await page.evaluate(() => history.length)
  await dialog(page).getByRole("button", { name: "Next PDF" }).click()

  await expect(page.getByRole("dialog", { name: `Preview of ${second}` })).toBeVisible()
  await expect(drawnPage(page)).toBeVisible()
  expect(paperRequests(cancelled)).toHaveLength(1)
  expect(await page.evaluate(() => history.length)).toBe(entries)
})

test("a password-protected paper shows the viewer's prompt and does not time out", async ({
  page,
}) => {
  await page.clock.install()
  await openSubject(page)
  const zeros = "0".repeat(64)
  const locked = PDF_BYTES.toString().replace(
    "trailer<<",
    `4 0 obj<</Filter/Standard/V 1/R 2/P -4/O<${zeros}>/U<${zeros}>>>endobj\n` +
      "trailer<</Encrypt 4 0 R/ID[<00><00>]",
  )
  await page.route(
    (url) => url.pathname.endsWith(".pdf"),
    (route) =>
      route.fulfill({
        contentType: "application/pdf",
        headers: { "access-control-allow-origin": "*" },
        body: locked,
      }),
  )

  await previewButton(page).click()
  await expect(page.frameLocator("[role=dialog] iframe").locator("#passwordDialog")).toBeVisible()
  await expect(dialog(page).getByText("Loading PDF...")).toHaveCount(0)

  await page.clock.fastForward(61000)
  await expect(dialog(page).getByText("This paper could not be loaded")).toHaveCount(0)
})

test("a broken paper offers Try again, which does not reuse the saved copy", async ({ page }) => {
  await openSubject(page)
  let served = 0
  await page.route(
    (url) => url.pathname.endsWith(".pdf"),
    (route) =>
      served++ === 0
        ? route.fulfill({
            contentType: "application/pdf",
            headers: { "access-control-allow-origin": "*" },
            body: "not a PDF",
          })
        : route.fallback(),
  )

  await previewButton(page).click()
  await expect(dialog(page).getByText("This paper could not be loaded")).toBeVisible()
  await dialog(page).getByRole("button", { name: "Try again" }).click()

  await expect(drawnPage(page)).toBeVisible()
  expect(served).toBe(2)
})

test("Try again refetches the viewer's files only when the viewer failed", async ({
  page,
  storage,
}) => {
  await recordViewerFetches(page)
  let viewerRequests = 0
  await page.route("**/pdfjs/**/viewer.mjs", (route) =>
    viewerRequests++ === 0 ? route.fulfill({ status: 404, body: "" }) : route.fallback(),
  )
  const tryAgain = dialog(page).getByRole("button", { name: "Try again" })
  await openSubject(page)

  await previewButton(page).click()
  await tryAgain.click()
  await expect(drawnPage(page)).toBeVisible()
  expect(await viewerFetches(page)).toEqual(
    expect.arrayContaining(
      ["viewer.html", "viewer.mjs", "pdf.mjs", "pdf.worker.mjs"].map((file) => `${file} reload`),
    ),
  )
  await page.keyboard.press("Escape")
  await expect(dialog(page)).toHaveCount(0)

  const fetched = (await viewerFetches(page)).length
  storage.isUp = false
  await previewButton(page, 1).click()
  await expect(tryAgain).toBeVisible()
  storage.isUp = true
  await tryAgain.click()
  await expect(drawnPage(page)).toBeVisible()
  expect(await viewerFetches(page)).toHaveLength(fetched)
})

test("a late Try again leaves the preview opened after it alone", async ({ page }) => {
  await recordViewerFetches(page, { hold: true })
  let viewerRequests = 0
  await page.route("**/pdfjs/**/viewer.mjs", (route) =>
    viewerRequests++ === 0 ? route.fulfill({ status: 404, body: "" }) : route.fallback(),
  )
  await openSubject(page)

  await previewButton(page).click()
  await dialog(page).getByRole("button", { name: "Try again" }).click()
  await dialog(page).getByRole("button", { name: "Next PDF" }).click()
  await dialog(page).getByRole("button", { name: "Previous PDF" }).click()
  await expect(drawnPage(page)).toBeVisible()
  const viewer = await dialog(page).locator("iframe").elementHandle()

  await page.evaluate(() => window.releaseViewerFetches!())
  await expect
    .poll(() => page.evaluate(() => window.viewerFilesRead))
    .toBe((await viewerFetches(page)).length)
  await page.evaluate(
    () => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))),
  )
  expect(await viewer!.evaluate((frame) => frame.isConnected)).toBe(true)
})
