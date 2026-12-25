import { expect, paperCards, SUBJECT, SUBJECT_URL, test } from "./fixtures"

test.beforeEach(async ({ page }) => {
  await page.goto("/papers")
  await expect(page.getByRole("link", { name: SUBJECT })).toBeVisible()
})

test("search comes before the letters, within reach of the top", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 })
  const search = page.getByRole("textbox", { name: "Search for subjects" })
  await expect
    .poll(async () => {
      const box = (await search.boundingBox())!
      return box.y + box.height
    })
    .toBeLessThan(300)
  await expect(page.getByText("Your one-stop destination")).toBeHidden()

  for (let i = 0; i < 4; i++) await page.keyboard.press("Tab")
  await expect(search).toBeFocused()
})

test("suggestions fit above a keyboard", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 450 })
  await page.getByRole("textbox", { name: "Search for subjects" }).pressSequentially("e")
  await expect(page.getByRole("listitem").first()).toBeVisible()
  await expect(page.getByRole("list")).toBeInViewport({ ratio: 1 })
})

test("Go to top makes way while searching", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 450 })
  const goToTop = page.getByRole("button", { name: "Go to top" })
  await page.getByRole("link", { name: SUBJECT }).scrollIntoViewIfNeeded()
  await expect(goToTop).toBeVisible()

  await page.getByRole("textbox", { name: "Search for subjects" }).fill("comp")
  await expect(goToTop).toBeHidden()
  await page.getByRole("button", { name: "Clear search" }).click()
  await expect(goToTop).toBeVisible()
})

test("only letters with subjects are enabled", async ({ page }) => {
  const letter = (l: string) =>
    page.getByRole("button", { name: `Jump to subjects starting with letter ${l}` })

  for (const enabled of ["A", "C", "D", "E", "I"]) await expect(letter(enabled)).toBeEnabled()
  for (const disabled of ["B", "Z"]) await expect(letter(disabled)).toBeDisabled()

  await letter("I").click()
  await expect(
    page.getByRole("link", { name: "Introduction to Industrial IOT 4.0" }),
  ).toBeInViewport()
})

test("search suggests subjects and opens one with the keyboard", async ({ page }) => {
  const search = page.getByRole("textbox", { name: "Search for subjects" })
  await search.fill("struct")
  await expect(page.getByRole("listitem")).toHaveText(["Data Structures"])

  await search.press("ArrowDown")
  await search.press("Enter")
  await expect(page).toHaveURL("/papers?subject=Data%20Structures")
  await expect(paperCards(page).first()).toBeVisible()
})

test("Enter opens the first suggestion", async ({ page }) => {
  const search = page.getByRole("textbox", { name: "Search for subjects" })
  await search.fill("networks")
  await expect(page.getByRole("listitem")).toHaveText(["Computer Networks"])

  await search.press("Enter")
  await expect(page).toHaveURL(SUBJECT_URL)
})

test("search knows M3 as Applied Mathematics", async ({ page }) => {
  await page.getByRole("textbox", { name: "Search for subjects" }).fill("m3")
  await expect(page.getByRole("listitem")).toHaveText(["Applied Mathematics"])
})

test("search says when no subject matches", async ({ page }) => {
  const search = page.getByRole("textbox", { name: "Search for subjects" })
  const status = page.getByRole("status")
  await expect(status).toBeEmpty()

  await search.fill("biology")
  await expect(status).toHaveText("No subjects found")
  await expect(page.getByRole("listitem")).toHaveCount(0)
  await search.press("Enter")
  await expect(page).toHaveURL("/papers")

  await page.getByRole("heading", { name: "Find Your Papers" }).click()
  await expect(status).toBeEmpty()
})

test("clearing the search hides suggestions", async ({ page }) => {
  const search = page.getByRole("textbox", { name: "Search for subjects" })
  await search.fill("comp")
  await expect(page.getByRole("listitem").first()).toBeVisible()
  await page.getByRole("button", { name: "Clear search" }).click()
  await expect(search).toHaveValue("")
  await expect(page.getByRole("listitem")).toHaveCount(0)
})

test("hovering a subject prefetches its page", async ({ page, appRequests, isMobile }) => {
  test.skip(isMobile, "hover only exists with a pointer")

  await page.getByRole("link", { name: SUBJECT }).hover()
  await expect
    .poll(() => appRequests.some((url) => url.startsWith(`/papers/${encodeURIComponent(SUBJECT)}`)))
    .toBe(true)

  await page.getByRole("link", { name: SUBJECT }).click()
  await expect(page).toHaveURL(SUBJECT_URL)
})

test("sweeping the pointer across the list prefetches only where it stops", async ({
  page,
  appRequests,
  isMobile,
}) => {
  test.skip(isMobile, "hover only exists with a pointer")
  await page.setViewportSize({ width: 1280, height: 1600 })
  await page.clock.install({ time: 0 })
  await page.clock.pauseAt(60_000)

  const subjects = [
    "Advanced Analysis",
    "Computer Networks",
    "Data Structures",
    "Engineering Chemistry",
    "Introduction to Industrial IOT 4.0",
  ]
  const centres = []
  for (const subject of subjects) {
    const button = page.getByRole("link", { name: subject })
    await expect(button).toBeInViewport()
    const box = (await button.boundingBox())!
    centres.push({ x: box.x + 10, y: box.y + box.height / 2 })
  }

  const prefetched = () => [
    ...new Set(
      appRequests
        .filter((url) => url.startsWith("/papers/"))
        .map((url) => decodeURIComponent(url.split("?")[0].slice("/papers/".length))),
    ),
  ]
  for (const { x, y } of centres) {
    await page.mouse.move(x, y)
    await page.clock.runFor(79)
  }
  expect(prefetched()).toEqual([])

  await page.clock.runFor(1)
  await expect.poll(prefetched).toEqual(["Introduction to Industrial IOT 4.0"])
})

test("Ctrl+click opens a subject in a new tab and leaves the list alone", async ({
  page,
  context,
  isMobile,
}) => {
  test.skip(isMobile, "needs a keyboard and a mouse")
  await page.goto("/papers", { waitUntil: "networkidle" })

  const newTab = context.waitForEvent("page")
  await page.getByRole("link", { name: SUBJECT }).click({ modifiers: ["ControlOrMeta"] })

  await expect(await newTab).toHaveURL(SUBJECT_URL)
  await expect(page).toHaveURL("/papers")
})
