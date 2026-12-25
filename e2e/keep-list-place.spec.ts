import type { Page } from "@playwright/test"
import { expect, openSubject, paperCards, SUBJECT, SUBJECT_URL, test } from "./fixtures"

const PLACE = 150

const subjectButton = (page: Page) => page.getByRole("button", { name: SUBJECT })
const arrow = (page: Page) => page.getByRole("button", { name: "Back to Subjects" })
const scrollTop = (page: Page) =>
  page.locator("#scrollable-content").evaluate((element) => element.scrollTop)
const scrollToPlace = (page: Page, place = PLACE) =>
  page.locator("#scrollable-content").evaluate((element, top) => {
    element.scrollTop = top
  }, place)

async function openWithoutScrolling(page: Page) {
  await subjectButton(page).evaluate((element: HTMLElement) => element.click())
  await expect(paperCards(page).first()).toBeVisible()
  await expect(page).toHaveURL(SUBJECT_URL)
}

async function expectListAt(page: Page, place: number) {
  await expect(page).toHaveURL("/papers")
  await expect(subjectButton(page)).toBeVisible()
  await expect.poll(() => scrollTop(page)).toBe(place)
}

async function openListFromHome(page: Page) {
  await page.goto("/")
  await page.getByRole("link", { name: "Search Papers" }).click()
  await expect(subjectButton(page)).toBeVisible()
}

test.beforeEach(async ({ page }) => {
  await page.setViewportSize({ width: page.viewportSize()!.width, height: 400 })
})

test("Back returns to the same place in the subject list", async ({ page, appRequests }) => {
  await openListFromHome(page)
  await scrollToPlace(page)
  await expectListAt(page, PLACE)
  await openWithoutScrolling(page)
  const loaded = appRequests.length

  await page.goBack()
  await expectListAt(page, PLACE)
  expect(appRequests.slice(loaded)).toEqual([])
})

test("the arrow agrees with Back", async ({ page }) => {
  await openListFromHome(page)
  await scrollToPlace(page)
  await openWithoutScrolling(page)

  await arrow(page).click()
  await expectListAt(page, PLACE)
  await page.goBack()
  await expect(page).toHaveURL("/")
})

test("a double tap on the arrow stays on the list", async ({ page }) => {
  await openListFromHome(page)
  await openWithoutScrolling(page)
  await arrow(page).evaluate((element: HTMLElement) => {
    element.click()
    element.click()
  })
  await expectListAt(page, 0)
  await page.goBack()
  await expect(page).toHaveURL("/")
})

test("the arrow still returns to the place after a reload", async ({ page }) => {
  await openListFromHome(page)
  await scrollToPlace(page)
  await openWithoutScrolling(page)
  await page.reload()
  await expect(paperCards(page).first()).toBeVisible()

  await arrow(page).click()
  await expectListAt(page, PLACE)
})

test("Back after a search keeps the place the search box scrolled to", async ({ page }) => {
  await openListFromHome(page)
  await page.setViewportSize({ width: page.viewportSize()!.width, height: 300 })
  const search = page.getByRole("textbox", { name: "Search for subjects" })
  await search.fill("networks")
  await expect.poll(() => scrollTop(page)).toBeGreaterThan(0)
  const place = await scrollTop(page)
  await page
    .getByRole("listitem")
    .getByRole("button")
    .evaluate((element: HTMLElement) => element.click())
  await expect(page).toHaveURL(SUBJECT_URL)
  await expect(paperCards(page).first()).toBeVisible()

  await page.goBack()
  await expectListAt(page, place)
  await expect(search).toHaveValue("")
  await expect(search).toBeInViewport()
})

test("a fresh visit to the list starts at the top", async ({ page }) => {
  await openListFromHome(page)
  await scrollToPlace(page)
  await openWithoutScrolling(page)
  await page.goBack()
  await expectListAt(page, PLACE)

  await openListFromHome(page)
  await expectListAt(page, 0)
})

test("the arrow on a shared link opens the list without leaving the site", async ({ page }) => {
  await openSubject(page)
  await scrollToPlace(page, 60)
  await arrow(page).evaluate((element: HTMLElement) => element.click())
  await expectListAt(page, 0)
  await page.goBack()
  await expect(page).toHaveURL(SUBJECT_URL)
})
