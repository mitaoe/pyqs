import { expect, openSubject, paperCards, test } from "./fixtures"

test("tapping a paper previews it, or ticks it while selecting", async ({ page }) => {
  await openSubject(page)
  const card = paperCards(page).first()
  const title = card.getByRole("heading")
  const dialog = page.getByRole("dialog")

  const download = page.waitForEvent("download")
  await card.getByRole("button", { name: "Download" }).click()
  await download
  await expect(dialog).toHaveCount(0)

  const box = (await title.boundingBox())!
  await page.mouse.move(box.x + 5, box.y + box.height / 2)
  await page.mouse.down()
  await page.mouse.move(box.x + 100, box.y + box.height / 2, { steps: 5 })
  await page.mouse.up()
  await expect(dialog).toHaveCount(0)

  const preview = (await card.getByRole("button", { name: "Preview" }).boundingBox())!
  const save = (await card.getByRole("button", { name: "Download" }).boundingBox())!
  const middle = preview.y + preview.height / 2
  await page.mouse.click((preview.x + preview.width + save.x) / 2, middle)
  await page.mouse.click(preview.x - 6, middle)
  await page.mouse.click(save.x + save.width / 2, save.y - 6)
  await expect(dialog).toHaveCount(0)

  await title.click()
  await expect(dialog).toBeVisible()
  await page.keyboard.press("Escape")
  await expect(dialog).toHaveCount(0)
  await expect(card.getByRole("button", { name: "Preview" })).toBeFocused()

  await page.getByRole("button", { name: "Enter selection mode" }).locator("visible=true").click()
  await title.click()
  await expect(card).toBeChecked()
  await expect(dialog).toHaveCount(0)
})
