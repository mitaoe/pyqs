import type { Page } from "@playwright/test"
import {
  expect,
  openSubject,
  openSubjectFromList,
  paperCards,
  SUBJECT,
  SUBJECT_PAPER_COUNT,
  SUBJECT_URL,
  test,
} from "./fixtures"

const visible = "visible=true"
const chip = (page: Page, name: string) =>
  page.getByRole("button", { name, exact: true }).locator(visible)
const filterButton = (page: Page) =>
  page.getByRole("button", { name: "Show filters" }).locator(visible)
const clearButton = (page: Page) => page.getByRole("button", { name: "Clear All Filters" })
const all = (page: Page) => page.getByText(`${SUBJECT_PAPER_COUNT} papers`, { exact: true })
const filtered = (page: Page) => page.getByText(`11 of ${SUBJECT_PAPER_COUNT} papers`)

async function pick2023(page: Page) {
  await filterButton(page).click()
  await chip(page, "2023").click()
  await page.getByRole("button", { name: "Close filters" }).locator(visible).click()
  await expect(filtered(page)).toBeVisible()
}

test("filters survive Back to the list and Forward", async ({ page, appRequests }) => {
  await page.goto("/papers")
  await openSubjectFromList(page)
  await pick2023(page)
  const loaded = appRequests.length

  await page.goBack()
  await expect(page).toHaveURL("/papers")
  await page.goForward()
  await expect(filtered(page)).toBeVisible()
  await expect(page).toHaveURL(SUBJECT_URL)
  expect(appRequests.slice(loaded)).toEqual([])
})

test("filters survive a reload and a trip off the subject", async ({ page }) => {
  await openSubject(page)
  await pick2023(page)
  await page.reload()
  await expect(filtered(page)).toBeVisible()

  await page.goto("/")
  await page.goBack()
  await expect(filtered(page)).toBeVisible()
})

test("the view and the place survive a reload, then Back and Forward", async ({
  page,
  isMobile,
}) => {
  const list = page.locator("[data-papers-list]")
  const container = page.locator("#scrollable-content")
  const scrollTop = () => container.evaluate((element) => element.scrollTop)
  const [usual, other] = isMobile ? ["list", "grid"] : ["grid", "list"]
  const expectKept = async () => {
    await expect(list).toHaveAttribute("data-view", other)
    await expect.poll(scrollTop).toBe(600)
  }

  await page.goto("/papers")
  await openSubjectFromList(page)
  await page.getByRole("button", { name: isMobile ? "Toggle view mode" : "List view" }).click()
  await expect(list).toHaveAttribute("data-view", other)
  await container.evaluate(async (element) => {
    element.scrollTop = 600
    await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)))
  })

  await page.reload()
  await expectKept()
  await page.goBack()
  await expect(page).toHaveURL("/papers")
  await page.goForward()
  await expectKept()

  await page.goto("/papers")
  await container.evaluate((element) => {
    element.scrollTop = element.scrollHeight
  })
  await expect.poll(scrollTop).toBeGreaterThan(200)
  await page
    .getByRole("link", { name: SUBJECT })
    .evaluate((element: HTMLElement) => element.click())
  await expect(page).toHaveURL(SUBJECT_URL)
  await expect(list).toHaveAttribute("data-view", usual)
  await expect(page.locator('#scrollable-content [style*="translateY"]')).toHaveCount(0)
  expect(await scrollTop()).toBe(0)
})

test("opening the subject afresh starts unfiltered", async ({ page }) => {
  await page.goto("/papers")
  await openSubjectFromList(page)
  await pick2023(page)
  await page.reload()
  await expect(filtered(page)).toBeVisible()

  await page.goto("/papers")
  await openSubjectFromList(page)
  await expect(all(page)).toBeVisible()
})

test("the toolbar names the filters and clears them for good", async ({ page }) => {
  await openSubject(page)
  await filterButton(page).click()
  await chip(page, "2023").click()
  await chip(page, "MSE").click()
  await page.goBack()
  await expect(page.getByText("2 of 60 papers")).toBeVisible()
  await expect(page.getByText("2023 · MSE")).toBeVisible()

  await clearButton(page).click()
  await expect(all(page)).toBeVisible()
  await expect(page.getByText("2023 · MSE")).toHaveCount(0)
  await expect(clearButton(page)).toHaveCount(0)

  await page.reload()
  await expect(all(page)).toBeVisible()
})

test("the empty state clears the filters", async ({ page }) => {
  await openSubject(page, "/papers?subject=Introduction%20to%20Industrial%20IOT%204.0")
  await filterButton(page).click()
  await chip(page, "ESE").click()
  await page.getByRole("button", { name: "Close filters" }).locator(visible).click()
  await expect(page.getByText("No papers match the current filters.")).toBeVisible()

  await clearButton(page).click()
  await expect(paperCards(page)).toHaveCount(1)
})

test("filter chips say whether they are on", async ({ page }) => {
  await openSubject(page)
  await filterButton(page).click()
  for (const name of ["2023", "MSE"]) {
    await expect(chip(page, name)).toHaveAttribute("aria-pressed", "false")
    await chip(page, name).click()
    await expect(chip(page, name)).toHaveAttribute("aria-pressed", "true")
  }
})
