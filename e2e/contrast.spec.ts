import type { Locator, Page } from "@playwright/test"
import { expect, openSubject, paperCards, test } from "./fixtures"

function contrast(element: Element) {
  const canvas = document.createElement("canvas")
  const context = canvas.getContext("2d", { willReadFrequently: true })!
  const paint = (color: string) => {
    context.fillStyle = color
    context.fillRect(0, 0, 1, 1)
  }
  const luminance = () => {
    const [r, g, b] = [...context.getImageData(0, 0, 1, 1).data].map((value) => {
      const channel = value / 255
      return channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4
    })
    return 0.2126 * r + 0.7152 * g + 0.0722 * b
  }

  const chain = []
  for (let node: Element | null = element; node; node = node.parentElement) chain.unshift(node)
  paint("#fff")
  for (const node of chain) paint(getComputedStyle(node).backgroundColor)
  const background = luminance()
  paint(getComputedStyle(element).color)
  const [darker, lighter] = [background, luminance()].sort((a, b) => a - b)
  return (lighter + 0.05) / (darker + 0.05)
}

async function expectReadable(page: Page, button: Locator) {
  await page.mouse.move(0, 0)
  await expect.poll(() => button.evaluate(contrast)).toBeGreaterThanOrEqual(4.5)
  await button.hover()
  await button.evaluate((element) => Promise.all(element.getAnimations().map((a) => a.finished)))
  await expect.poll(() => button.evaluate(contrast)).toBeGreaterThanOrEqual(4.5)
}

for (const theme of ["light", "dark"]) {
  test.describe(`${theme} theme`, () => {
    test.beforeEach(async ({ page }) => {
      await page.addInitScript((theme) => localStorage.setItem("theme", theme), theme)
    })

    test("buttons on the home page and subject list are readable", async ({ page }) => {
      await page.goto("/")
      await expectReadable(page, page.getByRole("link", { name: "Search Papers" }))

      await page.goto("/papers")
      await expectReadable(page, page.getByRole("link", { name: "MITAoE PYQs" }))
      await expectReadable(page, page.getByRole("button", { name: "Computer Networks" }))
      const letter = page.getByRole("button", { name: "Jump to subjects starting with letter A" })
      await letter.click()
      await expectReadable(page, letter)
      await expectReadable(page, page.getByRole("heading", { name: "A", exact: true }))
    })

    test("text on the home and browse pages is readable", async ({ page }) => {
      const expectLegible = (text: string) =>
        expect.poll(() => page.getByText(text).evaluate(contrast)).toBeGreaterThanOrEqual(4.5)

      await page.goto("/")
      await expectLegible("Access previous year question papers")

      await page.goto("/browse")
      await expectLegible("This page is now hidden from regular navigation")
    })

    test("buttons on a subject page are readable", async ({ page }) => {
      await openSubject(page)
      const visible = (name: string) =>
        page.getByRole("button", { name, exact: true }).locator("visible=true")
      const card = paperCards(page).first()
      await expectReadable(page, card.getByRole("button", { name: "Download" }))

      await expectReadable(page, visible("Enter selection mode"))
      await visible("Show filters").click()
      await visible("2024").click()
      await expectReadable(page, visible("2024"))
      await expectReadable(page, visible("Show filters"))
      await visible("Close filters").click()
      await expectReadable(page, visible("Clear All Filters"))

      await card.getByRole("button", { name: "Preview" }).click()
      await expectReadable(page, page.getByRole("button", { name: "Download paper" }))
      await page.getByRole("button", { name: "Close preview" }).click()

      await visible("Enter selection mode").click()
      await card.click()
      await expectReadable(page, visible("Exit selection mode"))
      await expectReadable(page, page.getByRole("button", { name: "Download 1 Paper" }))
    })

    test("the storage warning is readable", async ({ page, storage }) => {
      storage.isUp = false
      await openSubject(page)
      await expectReadable(page, page.getByText("Paper Storage Is Currently Unreachable"))
      await expectReadable(page, page.getByText("The paper storage service"))
      await expectReadable(page, page.getByRole("button", { name: "Recheck server status" }))
    })
  })
}
