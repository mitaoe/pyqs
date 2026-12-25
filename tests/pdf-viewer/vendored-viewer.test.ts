import { readFileSync } from "node:fs"
import { expect, test } from "vitest"
import pdfjs from "pdfjs-dist/package.json"

test("the vendored viewer comes from the same release as the installed pdfjs-dist", () => {
  const viewer = readFileSync("vendor/pdfjs-viewer/web/viewer.mjs", "utf8")

  expect(viewer).toContain(`const viewerVersion = "${pdfjs.version}"`)
})
