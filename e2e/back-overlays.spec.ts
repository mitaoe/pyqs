import type { Page } from "@playwright/test"
import {
  expect,
  openSubject,
  paperCards,
  SUBJECT,
  SUBJECT_PAPER_COUNT,
  SUBJECT_URL,
  test,
} from "./fixtures"

const dialog = (page: Page) => page.getByRole("dialog")
const filtersHeading = (page: Page) =>
  page.getByRole("heading", { name: "Filters" }).locator("visible=true")
const filterButton = (page: Page) =>
  page.getByRole("button", { name: "Show filters" }).locator("visible=true")
const previewButton = (page: Page, index = 0) =>
  paperCards(page).nth(index).getByRole("button", { name: "Preview" })
const scrollTop = (page: Page) =>
  page.locator("#scrollable-content").evaluate((element) => element.scrollTop)

async function openFromList(page: Page) {
  await page.goto("/papers")
  await page.getByRole("button", { name: SUBJECT }).click()
  await expect(paperCards(page).first()).toBeVisible()
  await expect(page).toHaveURL(SUBJECT_URL)
}

async function expectList(page: Page) {
  await expect(page).toHaveURL("/papers")
  await expect(page.getByRole("heading", { name: "Find Your Papers" })).toBeVisible()
}

test("Back closes the preview and keeps the same place on the subject", async ({
  page,
  appRequests,
}) => {
  await openFromList(page)
  await previewButton(page, 20).scrollIntoViewIfNeeded()
  const before = await scrollTop(page)
  await previewButton(page, 20).click()
  await expect(dialog(page)).toBeVisible()
  const loaded = appRequests.length

  await page.goBack()
  await expect(dialog(page)).toHaveCount(0)
  await expect(page).toHaveURL(SUBJECT_URL)
  expect(await scrollTop(page)).toBe(before)

  await page.goForward()
  await expect(dialog(page)).toBeVisible()
  await page.goBack()
  await expect(dialog(page)).toHaveCount(0)
  expect(appRequests.slice(loaded).filter((url) => !url.startsWith("/pdfjs/"))).toEqual([])
})

test("next and previous add no history", async ({ page }) => {
  await openFromList(page)
  const second = await paperCards(page).nth(1).getAttribute("data-paper-file")
  await previewButton(page).click()
  await page.getByRole("button", { name: "Next PDF" }).click()
  await page.getByRole("button", { name: "Next PDF" }).click()
  await page.getByRole("button", { name: "Previous PDF" }).click()
  await expect(page.getByRole("dialog", { name: `Preview of ${second}` })).toBeVisible()

  await page.goBack()
  await expect(dialog(page)).toHaveCount(0)
  await page.goBack()
  await expectList(page)
})

test("closing with the button or Escape leaves no extra step behind", async ({ page }) => {
  await openFromList(page)
  await previewButton(page).click()
  await page.getByRole("button", { name: "Close preview" }).dblclick()
  await expect(dialog(page)).toHaveCount(0)
  await previewButton(page).click()
  await expect(dialog(page)).toBeVisible()
  await page.keyboard.press("Escape")
  await page.keyboard.press("Escape")
  await expect(dialog(page)).toHaveCount(0)
  await expect(page).toHaveURL(SUBJECT_URL)

  await page.goBack()
  await expectList(page)
})

test("two quick Backs close the preview and then leave the subject", async ({ page }) => {
  await openFromList(page)
  await previewButton(page).click()
  await page.goBack()
  await page.goBack()
  await expectList(page)
  await expect(dialog(page)).toHaveCount(0)
})

test("a reload with the preview open leaves the list behind it where it was", async ({ page }) => {
  await openSubject(page)
  await previewButton(page).click()
  await expect(dialog(page)).toBeVisible()

  await page.reload()
  await expect(dialog(page)).toBeFocused()
  await expect(dialog(page)).toBeInViewport()
  await page.goBack()
  await expect(dialog(page)).toHaveCount(0)
  expect(await scrollTop(page)).toBe(0)
})

test("the preview of a shared link survives a reload and Back closes it", async ({ page }) => {
  await openSubject(page)
  await previewButton(page).click()
  await expect(dialog(page)).toBeVisible()
  await page.reload()
  await expect(dialog(page)).toBeVisible()
  await expect(page).toHaveURL(SUBJECT_URL)

  await page.goBack()
  await expect(dialog(page)).toHaveCount(0)
  await expect(paperCards(page).first()).toBeVisible()
})

test("a subject opened by its path closes the preview on Back without reloading", async ({
  page,
}) => {
  await openSubject(page, `/papers/${encodeURIComponent(SUBJECT)}`)
  await page.evaluate(() => Object.assign(window, { sameDocument: true }))
  await previewButton(page).click()
  await expect(dialog(page)).toBeVisible()
  await page.goBack()
  await expect(dialog(page)).toHaveCount(0)
  expect(await page.evaluate(() => "sameDocument" in window)).toBe(true)
})

test("Back closes the filter panel and keeps the filters", async ({ page, appRequests }) => {
  await openFromList(page)
  await filterButton(page).click()
  await page.getByRole("button", { name: "2023", exact: true }).locator("visible=true").click()
  const loaded = appRequests.length

  await page.goBack()
  await expect(filtersHeading(page)).toHaveCount(0)
  await expect(paperCards(page)).toHaveCount(11)
  await expect(page).toHaveURL(SUBJECT_URL)
  expect(appRequests.slice(loaded)).toEqual([])
})

test("closing the filter panel leaves no extra step behind", async ({ page }) => {
  await openFromList(page)
  await filterButton(page).click()
  await page.getByRole("button", { name: "Close filters" }).locator("visible=true").click()
  await expect(filtersHeading(page)).toHaveCount(0)
  await filterButton(page).click()
  await filterButton(page).click()
  await expect(filtersHeading(page)).toHaveCount(0)

  await page.goBack()
  await expectList(page)
})

test("a tap outside the filter panel only closes it", async ({ page }) => {
  await openSubject(page)
  await filterButton(page).click()
  await expect(filtersHeading(page)).toBeVisible()

  await page.getByRole("button", { name: "Back to Subjects" }).click()
  await expect(filtersHeading(page)).toHaveCount(0)
  await expect(page).toHaveURL(SUBJECT_URL)
  await expect(paperCards(page)).toHaveCount(SUBJECT_PAPER_COUNT)
})

test("Back after an unknown subject does not bounce back to it", async ({ page }) => {
  await page.goto("/")
  await page.goto("/papers?subject=Not%20A%20Subject")
  await expect(page).toHaveURL("/papers", { timeout: 10_000 })

  await page.goBack()
  await expect(page).toHaveURL("/")
})
