import type { Page } from "@playwright/test"
import { expect, openSubject, paperCards, SUBJECT, SUBJECT_URL, test } from "./fixtures"

const visible = "visible=true"
const enter = (page: Page) =>
  page.getByRole("button", { name: "Enter selection mode" }).locator(visible)
const exit = (page: Page) =>
  page.getByRole("button", { name: "Exit selection mode" }).locator(visible)
const download = (page: Page) => page.getByRole("button", { name: /Download .*Papers?/ })

async function openFromList(page: Page) {
  await page.goto("/papers")
  await page.getByRole("button", { name: SUBJECT }).click()
  await expect(paperCards(page).first()).toBeVisible()
  await expect(page).toHaveURL(SUBJECT_URL)
}

test("the select button is labelled and no tip covers the papers", async ({ page }) => {
  await openSubject(page)
  await expect(enter(page)).toHaveText("Select")
  await page.waitForTimeout(2000)
  await expect(page.getByRole("button", { name: "Got it!" })).toHaveCount(0)
})

test("Back leaves selection mode and clears it", async ({ page, appRequests }) => {
  await openFromList(page)
  await enter(page).click()
  await paperCards(page).first().click()
  await expect(download(page)).toBeVisible()
  const loaded = appRequests.length

  await page.goBack()
  await expect(page.getByRole("checkbox")).toHaveCount(0)
  await expect(download(page)).toHaveCount(0)
  await expect(page).toHaveURL(SUBJECT_URL)

  await page.goForward()
  await expect(exit(page)).toBeVisible()
  await expect(download(page)).toHaveCount(0)
  expect(appRequests.slice(loaded)).toEqual([])
})

test("leaving selection mode on the page leaves no extra step behind", async ({ page }) => {
  await openFromList(page)
  await enter(page).click()
  await exit(page).click()
  await expect(enter(page)).toBeVisible()

  await page.goBack()
  await expect(page).toHaveURL("/papers")
})

test("the arrow leaves the subject from selection mode", async ({ page }) => {
  await page.goto("/")
  await page.getByRole("link", { name: "Search Papers" }).click()
  await page.getByRole("button", { name: SUBJECT }).click()
  await enter(page).click()

  await page.getByRole("button", { name: "Back to Subjects" }).click()
  await expect(page).toHaveURL("/papers")
  await page.goBack()
  await expect(page).toHaveURL("/")
})

test("Back during a ZIP download leaves selection and the download finishes", async ({ page }) => {
  await openFromList(page)
  await enter(page).click()
  await page.getByRole("button", { name: "Select All" }).click()

  const zip = page.waitForEvent("download")
  await download(page).click()
  await expect(page.getByRole("progressbar", { name: "Batch download progress" })).toBeVisible()
  await page.goBack()
  await zip

  await expect(page.getByRole("heading", { name: "Download Complete" })).toHaveCount(0)
  await expect(enter(page)).toBeVisible()
  await enter(page).click()
  await expect(download(page)).toHaveCount(0)
})

test("the download button stays on one line on a narrow phone", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 })
  await openSubject(page)
  await enter(page).click()
  await page.getByRole("button", { name: "Select All" }).click()

  const button = page.getByRole("button", { name: "Download 50 of 60 Papers" })
  const lines = await button.locator("span").evaluate((label) => label.getClientRects().length)
  const box = (await button.boundingBox())!
  expect(lines).toBe(1)
  expect(box.height).toBeLessThan(60)
  expect(box.x).toBeGreaterThanOrEqual(0)
  expect(box.x + box.width).toBeLessThanOrEqual(360)
})
