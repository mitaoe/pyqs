import { test as base, expect, type Page, type Response } from "@playwright/test"

export const SUBJECT = "Computer Networks"
export const SUBJECT_URL = `/papers?subject=${encodeURIComponent(SUBJECT)}`
export const SUBJECT_PAPER_COUNT = 60

export const PDF_BYTES = Buffer.from(
  "%PDF-1.4\n1 0 obj<</Type/Catalog/Pages 2 0 R>>endobj\n" +
    "2 0 obj<</Type/Pages/Kids[3 0 R]/Count 1>>endobj\n" +
    "3 0 obj<</Type/Page/Parent 2 0 R/MediaBox[0 0 200 200]>>endobj\n" +
    "trailer<</Root 1 0 R>>\n%%EOF\n",
)

const CORS = { "access-control-allow-origin": "*" }

interface Storage {
  isUp: boolean
  requests: string[]
}

async function loadHydrated(page: Page, load: () => Promise<Response | null>) {
  const storageCheck = page.waitForResponse((response) => response.request().method() === "HEAD")
  const response = await load()
  if (!(await storageCheck).ok()) {
    await expect(page.getByText("Paper Storage Is Currently Unreachable")).toBeVisible()
  }
  return response
}

export const test = base.extend<{ storage: Storage; appRequests: string[] }>({
  storage: [
    async ({ page }, use) => {
      const storage: Storage = { isUp: true, requests: [] }

      await page.route(
        (url) => url.hostname !== "localhost",
        async (route) => {
          const url = route.request().url()
          storage.requests.push(url)
          if (!storage.isUp) return route.fulfill({ status: 503, headers: CORS, body: "down" })
          return route.fulfill({ contentType: "application/pdf", headers: CORS, body: PDF_BYTES })
        },
      )

      await use(storage)
    },
    { auto: true },
  ],

  appRequests: async ({ page }, use) => {
    const requests: string[] = []
    page.on("request", (request) => {
      const url = new URL(request.url())
      if (url.hostname === "localhost") requests.push(url.pathname + url.search)
    })
    await use(requests)
  },

  page: async ({ page, javaScriptEnabled }, use) => {
    await page.addInitScript(() => localStorage.setItem("cursor-style", "default"))
    if (javaScriptEnabled) {
      const goto = page.goto.bind(page)
      const reload = page.reload.bind(page)
      page.goto = (url, options) =>
        options?.waitUntil === "commit"
          ? goto(url, options)
          : loadHydrated(page, () => goto(url, options))
      page.reload = (options) => loadHydrated(page, () => reload(options))
    }
    await use(page)
  },
})

export { expect }

export const paperCards = (page: Page) => page.locator("[data-paper-file]")

export async function openSubject(page: Page, url = SUBJECT_URL) {
  await page.goto(url)
  await expect(paperCards(page).first()).toBeVisible()
}

export async function openSubjectFromList(page: Page) {
  await page.getByRole("link", { name: SUBJECT }).click()
  await expect(paperCards(page).first()).toBeVisible()
  await expect(page).toHaveURL(SUBJECT_URL)
  await expect(page.locator('#scrollable-content [style*="translateY"]')).toHaveCount(0)
}
