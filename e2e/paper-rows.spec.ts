import { expect, openSubject, test } from "./fixtures"

const COLLIDING = [
  "SY Btech_CS_Data Structure_SEM -III_JAN 2023.pdf",
  "SY Btech_CS_Data Structures_SEM -III_JAN 2023.pdf",
]

test.use({ viewport: { width: 360, height: 800 } })

test.beforeEach(async ({ page, isMobile }) => {
  test.skip(!isMobile, "phone layout only")
  await openSubject(page, "/papers?subject=Data%20Structures")
})

test("phones show what differs between papers without cutting anything", async ({ page }) => {
  const [first, second] = COLLIDING.map((name) => page.locator(`[data-paper-file="${name}"]`))

  await expect(first.locator("h3")).toContainText("CS · Jan · SY · Sem III", {
    useInnerText: true,
  })
  await expect(first.getByText(COLLIDING[0]).filter({ visible: true })).toBeVisible()
  await expect(second.getByText(COLLIDING[1]).filter({ visible: true })).toBeVisible()

  const cut = await page
    .locator("h2, [data-paper-file] h3, [data-paper-file] p")
    .evaluateAll((texts) =>
      texts
        .filter((text) => text.scrollWidth > text.clientWidth)
        .map((text) => (text as HTMLElement).innerText),
    )
  expect(cut).toEqual([])
})

test("a paper for another course title shows its file name", async ({ page }) => {
  const name = "SY_IT_Data Structures & Applications_MAR 2018.pdf"
  const card = page.locator(`[data-paper-file="${name}"]`)

  await expect(card.locator("p")).toHaveText(name)
})

test("the viewer on a phone says which paper is open", async ({ page }) => {
  await page
    .locator(`[data-paper-file="${COLLIDING[0]}"]`)
    .getByRole("button", { name: "Preview" })
    .click()

  const heading = page.getByRole("dialog").getByRole("heading")
  await expect(heading).toContainText("CS · Jan · SY · Sem III", { useInnerText: true })
  await expect(heading).toContainText(COLLIDING[0], { useInnerText: true })
  expect(await heading.evaluate((title) => title.scrollWidth > title.clientWidth)).toBe(false)
})
