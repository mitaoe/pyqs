import { readFile } from "node:fs/promises"
import JSZip from "jszip"
import { expect, openSubject, paperCards, PDF_BYTES, test } from "./fixtures"

const visible = "visible=true"

const previewButton = (card: import("@playwright/test").Locator) =>
  card.getByRole("button", { name: "Preview" })
const downloadButton = (card: import("@playwright/test").Locator) =>
  card.getByRole("button", { name: "Download" })

test("a single paper downloads straight from paper storage", async ({ page, storage }) => {
  await openSubject(page)
  const card = paperCards(page).first()
  const fileName = await card.getAttribute("data-paper-file")

  const download = page.waitForEvent("download")
  await downloadButton(card).click()

  expect((await download).suggestedFilename()).toBe(fileName)
  expect(await readFile((await (await download).path())!)).toEqual(PDF_BYTES)
  expect(storage.requests.some((url) => url.endsWith(".pdf"))).toBe(true)
})

test("selected papers download as one ZIP with progress", async ({ page }) => {
  await openSubject(page)
  await page.getByRole("button", { name: "Enter selection mode" }).locator(visible).click()

  const names = await paperCards(page).evaluateAll((cards) =>
    cards.slice(0, 3).map((card) => card.getAttribute("data-paper-file")!),
  )
  for (const name of names) await page.locator(`[data-paper-file="${name}"]`).click()
  await expect(page.getByRole("button", { name: "Download 3 Papers" })).toBeVisible()

  const download = page.waitForEvent("download")
  await page.getByRole("button", { name: "Download 3 Papers" }).click()
  await expect(page.getByRole("progressbar", { name: "Batch download progress" })).toBeVisible()

  const zipFile = await download
  expect(zipFile.suggestedFilename()).toBe("Computer_Networks_Papers.zip")
  const zip = await JSZip.loadAsync(await readFile((await zipFile.path())!))
  expect(Object.keys(zip.files).sort()).toEqual(
    names.map((n) => (n.endsWith(".pdf") ? n : `${n}.pdf`)).sort(),
  )

  await expect(page.getByRole("heading", { name: "Download Complete" })).toBeVisible()
  await expect(page.getByRole("button", { name: "Download 3 Papers" })).toHaveCount(0, {
    timeout: 5000,
  })
  await expect(
    page.getByRole("button", { name: "Enter selection mode" }).locator(visible),
  ).toBeVisible()
})

test("papers that share a file name are listed, selected and zipped separately", async ({
  page,
}) => {
  await openSubject(page, "/papers?subject=Engineering%20Chemistry")
  const name = "FE-BTech_Chemistry_SEM I_DEC 2016"
  const sameName = page.locator(`[data-paper-file="${name}.pdf"]`)
  await expect(sameName).toHaveCount(2)
  await expect(sameName.first()).toContainText("DEC Re Exam")
  await expect(sameName.last()).toContainText("FY BTech DEC 2016")
  await previewButton(sameName.first()).click()
  await expect(
    page.getByRole("dialog", { name: `Preview of DEC Re Exam: ${name}.pdf` }),
  ).toBeVisible()
  await page.keyboard.press("Escape")
  await expect(page.getByRole("dialog")).toHaveCount(0)

  await page.getByRole("button", { name: "Enter selection mode" }).locator(visible).click()
  await sameName.first().click()
  await expect(page.getByRole("button", { name: "Download 1 Paper" })).toBeVisible()
  await sameName.last().click()

  const download = page.waitForEvent("download")
  await page.getByRole("button", { name: "Download 2 Papers" }).click()
  const zip = await JSZip.loadAsync(await readFile((await (await download).path())!))
  expect(Object.keys(zip.files).sort()).toEqual([`${name} (2).pdf`, `${name}.pdf`])
})

test("one selected paper is kept on the device", async ({ page, storage }) => {
  await openSubject(page)
  const card = paperCards(page).first()
  const save = async () => {
    await page.getByRole("button", { name: "Enter selection mode" }).locator(visible).click()
    await card.click()
    const download = page.waitForEvent("download")
    await page.getByRole("button", { name: "Download 1 Paper" }).click()
    return readFile((await (await download).path())!)
  }
  expect(await save()).toEqual(PDF_BYTES)

  storage.isUp = false
  const requested = () => storage.requests.filter((url) => url.endsWith(".pdf")).length
  const before = requested()
  expect(await save()).toEqual(PDF_BYTES)
  expect(requested()).toBe(before)
})

test("select all picks every visible paper", async ({ page }) => {
  await openSubject(page)
  await page.getByRole("button", { name: "Enter selection mode" }).locator(visible).click()
  await page.getByRole("button", { name: "Select All" }).click()
  await expect(page.getByRole("button", { name: "Download 50 of 60 Papers" })).toBeVisible()
  await page.getByRole("button", { name: "Deselect All" }).click()
  await expect(page.getByRole("button", { name: /Download \d+ Papers?/ })).toHaveCount(0)
})

test("more than 50 selected papers download in two ZIPs without unticking any", async ({
  page,
}) => {
  await openSubject(page)
  await page.getByRole("button", { name: "Enter selection mode" }).locator(visible).click()
  await page.getByRole("button", { name: "Select All" }).click()

  const zipped: string[] = []
  for (const [label, count] of [
    ["Download 50 of 60 Papers", 50],
    ["Download 10 Papers", 10],
  ] as const) {
    const download = page.waitForEvent("download")
    await page.getByRole("button", { name: label }).click()
    const zip = await JSZip.loadAsync(await readFile((await (await download).path())!))
    const names = Object.keys(zip.files)
    expect(names).toHaveLength(count)
    zipped.push(...names)
    await expect(page.getByRole("heading", { name: "Download Complete" })).toHaveCount(0)
  }

  expect(new Set(zipped).size).toBe(60)
  await expect(
    page.getByRole("button", { name: "Enter selection mode" }).locator(visible),
  ).toBeVisible()
})

test("preview opens our own PDF viewer and steps through papers", async ({ page, storage }) => {
  await openSubject(page)
  const first = await paperCards(page).first().getAttribute("data-paper-file")
  const second = await paperCards(page).nth(1).getAttribute("data-paper-file")

  await previewButton(paperCards(page).first()).click()
  const dialog = page.getByRole("dialog", { name: `Preview of ${first}` })
  await expect(dialog).toBeVisible()
  await page.keyboard.press("Escape")
  await expect(page.getByRole("dialog")).toHaveCount(0)

  await previewButton(paperCards(page).first()).click()
  await expect(dialog).toBeVisible()
  await expect(dialog.locator("iframe")).toHaveAttribute(
    "src",
    /^\/pdfjs\/[\d.]+\/web\/viewer\.html\?file=$/,
  )

  await dialog.getByRole("button", { name: "Next PDF" }).click()
  await expect(page.getByRole("dialog", { name: `Preview of ${second}` })).toBeVisible()
  await page.getByRole("button", { name: "Previous PDF" }).click()
  await expect(page.getByRole("dialog", { name: `Preview of ${first}` })).toBeVisible()

  await page.keyboard.press("Escape")
  await expect(page.getByRole("dialog")).toHaveCount(0)
  expect(storage.requests.filter((url) => url.includes("mozilla"))).toEqual([])
})

test("the preview shows a spinner until the viewer has loaded", async ({ page }) => {
  await openSubject(page)
  await page.route("**/pdfjs/**/viewer.html*", () => {})
  await previewButton(paperCards(page).first()).click()

  const spinner = page.getByRole("dialog").locator(".animate-spin")
  await expect(spinner).toBeVisible()
  await expect(spinner).toHaveCSS("border-top-width", "3px")
})

test("closing the preview twice in a row does not reach the page behind it", async ({
  page,
  hasTouch,
}) => {
  await openSubject(page)
  await previewButton(paperCards(page).first()).click()
  const close = page.getByRole("button", { name: "Close preview" })
  await close.click({ trial: true })
  const box = (await close.boundingBox())!
  const x = box.x + box.width / 2
  const y = box.y + box.height / 2

  const clicks = await page.evaluateHandle(() => {
    const behind: string[] = []
    const viewer = document.querySelector('[role="dialog"]')!.parentElement!
    document.addEventListener(
      "click",
      (event) => {
        const target = event.target as Element
        if (viewer.contains(target)) return
        event.preventDefault()
        event.stopPropagation()
        behind.push(target.closest("a, button")?.outerHTML ?? target.tagName)
      },
      true,
    )
    return behind
  })
  const press = () => (hasTouch ? page.touchscreen.tap(x, y) : page.mouse.click(x, y))
  await press()
  await press()

  await expect(page.getByRole("dialog")).toHaveCount(0)
  expect(await clicks.jsonValue()).toEqual([])
})

test("when paper storage is down, a banner explains and unsaved papers are refused", async ({
  page,
  storage,
}) => {
  storage.isUp = false
  await openSubject(page)
  const card = paperCards(page).first()
  const refusal = page.getByText("Paper storage is currently unreachable.")

  await expect(page.getByText("Paper Storage Is Currently Unreachable")).toBeVisible()
  await downloadButton(card).click()
  await expect(refusal.filter({ hasText: "Please try again later." })).toBeVisible()
  await previewButton(card).click()
  await expect(refusal.filter({ hasText: "Preview is unavailable." })).toBeVisible()
  await expect(page.getByRole("dialog")).toHaveCount(0)
  expect(storage.requests.filter((url) => url.endsWith(".pdf"))).toEqual([])

  const healthChecks = () => storage.requests.filter((url) => new URL(url).pathname === "/").length
  await expect.poll(healthChecks).toBeGreaterThanOrEqual(2)
  await expect(page.getByRole("button", { name: "Recheck server status" })).toBeEnabled()

  storage.isUp = true
  await page.getByRole("button", { name: "Recheck server status" }).click()
  await expect(page.getByText("Paper Storage Is Currently Unreachable")).toHaveCount(0)
})

test("papers saved on the device still open and download while storage is down", async ({
  page,
  storage,
}) => {
  await openSubject(page)
  const save = async (button: import("@playwright/test").Locator) => {
    const download = page.waitForEvent("download")
    await button.click()
    await download
  }
  const select = async () => {
    await page.getByRole("button", { name: "Enter selection mode" }).locator(visible).click()
    await paperCards(page).nth(0).click()
    await paperCards(page).nth(1).click()
  }
  await save(downloadButton(paperCards(page).nth(0)))
  await save(downloadButton(paperCards(page).nth(1)))

  storage.isUp = false
  await page.reload()
  await expect(page.getByText("Paper Storage Is Currently Unreachable")).toBeVisible()
  const requested = () => storage.requests.filter((url) => url.endsWith(".pdf")).length
  const before = requested()

  await previewButton(paperCards(page).first()).click()
  await expect(
    page.frameLocator("[role=dialog] iframe").locator(".page canvas").first(),
  ).toBeVisible()
  await page.keyboard.press("Escape")
  await expect(page.getByRole("dialog")).toHaveCount(0)
  await save(downloadButton(paperCards(page).first()))
  await select()
  await save(page.getByRole("button", { name: "Download 2 Papers" }))

  expect(requested()).toBe(before)
})

test("papers already saved on the device stay listed and download without the network", async ({
  page,
  storage,
}) => {
  await openSubject(page)
  const card = paperCards(page).first()
  const save = async () => {
    const download = page.waitForEvent("download")
    await downloadButton(card).click()
    await download
  }
  await save()

  await page.evaluate(async () => {
    const db = await new Promise<IDBDatabase>((resolve) => {
      const request = indexedDB.open("mitaoe-pyqs-cache", 1)
      request.onsuccess = () => resolve(request.result)
    })
    const transaction = db.transaction("pdfs", "readwrite")
    for (const id of ["earlier-1", "earlier-2"]) {
      const data = new ArrayBuffer(1024 * 1024)
      const date = new Date()
      transaction.objectStore("pdfs").put({
        id,
        url: id,
        fileName: id,
        data,
        subject: "Computer Networks",
        year: "2024",
        cachedAt: date,
        lastAccessed: date,
        size: data.byteLength,
      })
    }
    await new Promise((resolve) => (transaction.oncomplete = resolve))
    db.close()
    localStorage.removeItem("pdf-cache-sizes")
  })
  await page.reload()

  const requested = () => storage.requests.filter((url) => url.endsWith(".pdf")).length
  const before = requested()
  await save()
  expect(requested()).toBe(before)

  await page.getByRole("button", { name: "Open settings" }).click()
  await expect(page.getByRole("button", { name: "Clear Cache" })).toContainText("3 papers • 2 MB")
})
