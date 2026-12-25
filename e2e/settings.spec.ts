import { expect, test } from "./fixtures"

test.beforeEach(async ({ page }) => {
  await page.goto("/")
  await page.getByRole("button", { name: "Open settings" }).click()
})

test("theme toggles between dark and light", async ({ page }) => {
  const html = page.locator("html")
  await expect(html).toHaveClass(/dark/)
  await page.getByRole("button", { name: "Theme" }).click()
  await expect(html).toHaveClass(/light/)
  await page.reload()
  await expect(html).toHaveClass(/light/)
})

test("the ghost cursor can be switched on and is remembered", async ({ page, isMobile }) => {
  test.skip(isMobile, "needs a mouse")
  await page.getByRole("button", { name: "Cursor" }).click()
  await expect.poll(() => page.evaluate(() => localStorage.getItem("cursor-style"))).toBe("ghost")
  await page.mouse.move(400, 400)
  await expect(page.locator(".pointer-events-none.fixed svg")).toBeVisible()
})

test("a touch screen gets no ghost cursor until a mouse is connected", async ({
  page,
  isMobile,
}) => {
  test.skip(!isMobile, "needs a touch screen")
  await page.addInitScript(() => localStorage.setItem("cursor-style", "ghost"))
  await page.reload()
  await page.getByRole("heading", { name: "PYQs" }).tap()
  await page.getByRole("button", { name: "Open settings" }).click()
  await page.waitForLoadState("networkidle")

  const ghost = page.locator(".pointer-events-none.fixed svg")
  const setting = page.getByRole("button", { name: "Cursor" })
  await expect(page.getByRole("button", { name: "Theme" })).toBeVisible()
  await expect(setting).toHaveCount(0)
  await expect(ghost).toHaveCount(0)

  const session = await page.context().newCDPSession(page)
  await session.send("Emulation.setTouchEmulationEnabled", { enabled: false })
  await expect(setting).toBeVisible()
  await page.mouse.move(200, 400)
  await expect(ghost).toBeVisible()
})

test("touching a laptop screen leaves the ghost cursor where the mouse put it", async ({
  page,
  isMobile,
}) => {
  test.skip(isMobile, "needs a mouse")
  await page.addInitScript(() => localStorage.setItem("cursor-style", "ghost"))
  await page.reload()

  const ghost = page.locator(".pointer-events-none.fixed")
  const centre = async () => {
    const box = (await ghost.boundingBox())!
    return Math.round(box.x + box.width / 2)
  }
  await expect(ghost.locator("svg")).toBeVisible()
  await page.mouse.move(300, 400)
  await expect.poll(centre).toBe(300)

  const session = await page.context().newCDPSession(page)
  const touchPoints = [{ x: 900, y: 400 }]
  await session.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints })
  await session.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] })
  const furthest = await ghost.evaluate(
    (el) =>
      new Promise<number>((resolve) => {
        let furthest = 0
        let frames = 30
        const sample = () => {
          const box = el.getBoundingClientRect()
          furthest = Math.max(furthest, box.x + box.width / 2)
          if (--frames === 0) resolve(Math.round(furthest))
          else requestAnimationFrame(sample)
        }
        requestAnimationFrame(sample)
      }),
  )
  expect(furthest).toBe(300)
})

test("clear cache is disabled until a paper has been cached", async ({ page }) => {
  await expect(page.getByText("No cached papers")).toBeVisible()
  await expect(page.getByRole("button", { name: /Clear Cache/ })).toBeDisabled()
})
