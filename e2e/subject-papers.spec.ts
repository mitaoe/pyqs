import { expect, openSubject, paperCards, SUBJECT_PAPER_COUNT, test } from "./fixtures"

const filterButton = (page: import("@playwright/test").Page) =>
  page.getByRole("button", { name: "Show filters" }).locator("visible=true")

test.beforeEach(async ({ page }) => {
  await openSubject(page)
})

test("papers are listed newest first", async ({ page }) => {
  const years = await paperCards(page).evaluateAll((cards) =>
    cards.map((card) => parseInt(card.querySelector("span")!.textContent!) || 0),
  )
  expect(years.length).toBeGreaterThan(1)
  expect(years).toEqual([...years].sort((a, b) => b - a))
})

test("year and exam type filters narrow the list and can be cleared", async ({ page }) => {
  await filterButton(page).click()
  const dropdown = page
    .getByRole("heading", { name: "Filters" })
    .locator("visible=true")
    .locator("../..")

  await dropdown.getByRole("button", { name: "2023", exact: true }).click()
  await expect(page.getByText("11 of 60 papers")).toBeVisible()

  await dropdown.getByRole("button", { name: "MSE", exact: true }).click()
  await expect(page.getByText("2 of 60 papers")).toBeVisible()
  await expect(paperCards(page)).toHaveCount(2)

  await dropdown.getByRole("button", { name: "Clear All Filters" }).click()
  await expect(page.getByText(`${SUBJECT_PAPER_COUNT} papers`)).toBeVisible()
})

test("an impossible filter combination shows the empty state", async ({ page }) => {
  await page.goto("/papers?subject=Introduction%20to%20Industrial%20IOT%204.0")
  await expect(paperCards(page)).toHaveCount(1)

  await filterButton(page).click()
  await page.getByRole("button", { name: "ESE", exact: true }).locator("visible=true").click()
  await expect(page.getByText("No papers match the current filters.")).toBeVisible()
  await expect(page.getByText("0 of 1 papers")).toBeVisible()
})

test("view mode switches between grid and list", async ({ page, isMobile }) => {
  test.skip(isMobile, "the desktop toggle is hidden on phones")

  const grid = page.locator('[data-papers-list][data-view="grid"]')
  await expect(grid).toBeVisible()
  await page.getByRole("button", { name: "List view" }).click()
  await expect(grid).toHaveCount(0)
  await expect(page.locator("[data-papers-list]")).toBeVisible()
  await page.getByRole("button", { name: "Grid view" }).click()
  await expect(grid).toBeVisible()
})

test("small tablets can switch views and keep the choice", async ({ page, isMobile }) => {
  test.skip(isMobile, "the test sets its own widths")
  const grid = page.locator('[data-papers-list][data-view="grid"]')

  await page.setViewportSize({ width: 700, height: 800 })
  await expect(grid).toBeVisible()
  await page.getByRole("button", { name: "List view" }).click()
  await expect(grid).toHaveCount(0)
  const row = paperCards(page).first()
  const rightEdge = async (locator: typeof row) => {
    const box = (await locator.boundingBox())!
    return box.x + box.width
  }
  await expect
    .poll(
      async () =>
        (await rightEdge(row.getByRole("button", { name: "Download" }))) - (await rightEdge(row)),
    )
    .toBeLessThan(0)

  const title = row.getByRole("heading")
  expect((await title.boundingBox())!.height).toBeGreaterThan(40)
  const preview = (await row.getByRole("button", { name: "Preview" }).boundingBox())!
  expect(preview.x - (await rightEdge(title))).toBeGreaterThanOrEqual(12)

  await page.setViewportSize({ width: 360, height: 700 })
  await page.getByRole("button", { name: "Toggle view mode" }).click()
  await expect(grid).toBeVisible()
  await page.setViewportSize({ width: 700, height: 360 })
  await expect(page.getByRole("button", { name: "Grid view" })).toBeVisible()
  await expect(grid).toBeVisible()
})

test("phones get the list view", async ({ page, isMobile }) => {
  test.skip(!isMobile, "phone layout only")
  await expect(page.locator('[data-papers-list][data-view="grid"]')).toHaveCount(0)

  const card = paperCards(page).first()
  await expect(card.getByRole("button", { name: "Preview" })).toBeVisible()
  await expect(card.getByRole("button", { name: "Download" })).toBeVisible()
})

test("the chosen view survives the mobile address bar resizing the page", async ({
  page,
  isMobile,
}) => {
  test.skip(!isMobile, "phone layout only")
  await page.getByRole("button", { name: "Toggle view mode" }).click()
  await expect(page.locator('[data-papers-list][data-view="grid"]')).toBeVisible()

  const { width, height } = page.viewportSize()!
  await page.setViewportSize({ width, height: height - 60 })
  await page.setViewportSize({ width, height })
  await expect(page.locator('[data-papers-list][data-view="grid"]')).toBeVisible()
})

test("papers can be selected with the keyboard", async ({ page }) => {
  await expect(page.getByRole("checkbox")).toHaveCount(0)
  await page.getByRole("button", { name: "Enter selection mode" }).locator("visible=true").click()

  const card = paperCards(page).first()
  const fileName = (await card.getAttribute("data-paper-file"))!
  await expect(page.getByRole("checkbox")).toHaveCount(SUBJECT_PAPER_COUNT)
  await expect(card).toHaveRole("checkbox")
  await expect(card).toHaveAccessibleName(fileName)
  await expect(card).not.toBeChecked()

  await page.getByRole("button", { name: "Select All" }).focus()
  for (let i = 0; i < 6; i++) {
    await page.keyboard.press("Tab")
    if (await card.evaluate((element) => element === document.activeElement)) break
  }
  await expect(card).toBeFocused()
  await expect(card).not.toHaveCSS("box-shadow", "none")

  await page.keyboard.press("Space")
  await expect(card).toBeChecked()
  await expect(page.getByRole("button", { name: "Download 1 Paper" })).toBeVisible()
  await page.keyboard.press("Space")
  await expect(card).not.toBeChecked()
})
