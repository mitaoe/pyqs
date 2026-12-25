import { test as base, expect, type Page } from "@playwright/test"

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

  page: async ({ page }, use) => {
    await page.addInitScript(() => localStorage.setItem("cursor-style", "default"))
    await use(page)
  },
})

export { expect }

export const paperCards = (page: Page) => page.locator("[data-paper-file]")

export async function openSubject(page: Page, url = SUBJECT_URL) {
  const storageCheck = page.waitForResponse((response) => response.request().method() === "HEAD")
  await page.goto(url)
  if (!(await storageCheck).ok()) {
    await expect(page.getByText("Paper Storage Is Currently Unreachable")).toBeVisible()
  }
  await expect(paperCards(page).first()).toBeVisible()
}
