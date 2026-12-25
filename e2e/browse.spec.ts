import { expect, test } from "./fixtures"

function folder(path: string, ...children: ReturnType<typeof file>[]) {
  return {
    name: path.split("/").at(-1)!,
    path,
    type: "directory",
    children: Object.fromEntries(children.map((child) => [child.name.replace(/\./g, "_"), child])),
  }
}

function file(name: string) {
  return { name, path: name, type: "file", children: {} }
}

const structure = {
  name: "root",
  path: "",
  type: "directory",
  children: {
    E: folder("E", file("wrong folder.pdf")),
    "E&TC": folder("E&TC", file("signals.pdf")),
    "M_TECH Dec 2023": folder("M.TECH Dec 2023", file("thesis.pdf")),
  },
}

test.beforeEach(async ({ page }) => {
  await page.route("**/api/directory", (route) => route.fulfill({ json: { structure } }))
})

for (const [name, paper] of [
  ["E&TC", "signals_pdf"],
  ["M.TECH Dec 2023", "thesis_pdf"],
]) {
  test(`/browse opens the folder ${name}`, async ({ page }) => {
    await page.goto("/browse")
    await page.getByRole("button", { name: name.replace(".", "_") }).click()
    await expect(page.getByText(paper)).toBeVisible()

    await page.reload()
    await expect(page.getByText(paper)).toBeVisible()
  })
}

test("/browse does not open a folder under a lookalike name", async ({ page }) => {
  await page.goto("/browse?path=M_TECH%20Dec%202023")
  await expect(page.getByText("Directory not found").first()).toBeVisible()
})
