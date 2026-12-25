import type { Locator, Page } from "@playwright/test"
import { expect, openSubject, paperCards, SUBJECT, SUBJECT_URL, test } from "./fixtures"

const isPainted = (locator: Locator) =>
  locator.evaluate((element) => {
    for (let node: Element | null = element; node; node = node.parentElement) {
      if (getComputedStyle(node).opacity === "0") return false
    }
    return getComputedStyle(element).visibility === "visible"
  })

const top = async (locator: Locator) => (await locator.boundingBox())!.y

const countShownPapers = (page: Page) =>
  page.addInitScript(() => {
    const counts = new Set<number>()
    Object.assign(window, { shownPaperCounts: counts })
    const sample = () => {
      const cards = document.querySelectorAll("[data-paper-file]")
      if (cards.length && getComputedStyle(cards[0]).visibility === "visible") {
        counts.add(cards.length)
      }
      requestAnimationFrame(sample)
    }
    requestAnimationFrame(sample)
  })

test.describe("with scripts off", () => {
  test.use({ javaScriptEnabled: false })

  test("home, the subject list and a subject can be read", async ({ page, isMobile }) => {
    await page.goto("/")
    expect(await isPainted(page.getByRole("heading", { name: "PYQs" }))).toBe(true)
    expect(await isPainted(page.getByRole("link", { name: "Search Papers" }))).toBe(true)

    await page.goto("/papers")
    expect(await isPainted(page.getByRole("link", { name: SUBJECT }))).toBe(true)

    await page.goto(SUBJECT_URL)
    const cards = paperCards(page)
    expect(await isPainted(cards.first())).toBe(true)
    expect((await top(cards.nth(1))) === (await top(cards.first()))).toBe(!isMobile)
  })
})

test("the three pages load without errors, also back on a filtered subject", async ({ page }) => {
  const errors: string[] = []
  page.on("pageerror", (error) => errors.push(error.message))
  page.on("console", (message) => {
    if (message.type() === "error" || /hydrat/i.test(message.text())) errors.push(message.text())
  })
  await countShownPapers(page)

  await page.goto("/", { waitUntil: "networkidle" })
  await page.goto("/papers", { waitUntil: "networkidle" })
  await openSubject(page)
  await page.getByRole("button", { name: "Show filters" }).locator("visible=true").click()
  await page.getByRole("button", { name: "MSE", exact: true }).locator("visible=true").click()
  await expect(page.getByText(/of 60 papers/)).toBeVisible()
  const filtered = await paperCards(page).count()

  await page.reload({ waitUntil: "networkidle" })
  await expect(paperCards(page)).toHaveCount(filtered)
  await expect(paperCards(page).first()).toBeVisible()
  expect(
    await page.evaluate(() => [
      ...(window as unknown as { shownPaperCounts: Set<number> }).shownPaperCounts,
    ]),
  ).toEqual([filtered])
  expect(errors).toEqual([])
})

test("a search typed before the scripts arrive still suggests subjects", async ({ page }) => {
  let releaseScripts = () => {}
  const held = new Promise<void>((resolve) => (releaseScripts = resolve))
  await page.route("**/_next/static/**/*.js", async (route) => {
    await held
    await route.continue()
  })

  await page.goto("/papers", { waitUntil: "commit" })
  await page.getByRole("textbox", { name: "Search for subjects" }).fill("networks")
  releaseScripts()

  await expect(page.getByRole("listitem").filter({ hasText: SUBJECT })).toBeVisible()
})

test("a subject and the back arrow work before the scripts arrive", async ({ page }) => {
  await page.route("**/_next/static/**/*.js", () => {})

  await page.goto("/papers", { waitUntil: "commit" })
  await page.getByRole("link", { name: SUBJECT }).click()
  await expect(page).toHaveURL(SUBJECT_URL)
  await expect(paperCards(page).first()).toBeVisible()

  await page.getByRole("link", { name: "Back to Subjects" }).click()
  await expect(page).toHaveURL("/papers")
  await expect(page.getByRole("link", { name: SUBJECT })).toBeVisible()
})
