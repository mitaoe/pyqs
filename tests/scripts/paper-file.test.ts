import { describe, expect, it } from "vitest"
import { isPaperFile } from "@/utils/paperFile"

describe("isPaperFile", () => {
  it("recognises papers whatever the case of the extension", () => {
    for (const name of [
      "FE-BTech_Applied Mechanics_SEM II_Feb 2017.pdf",
      "FE-BTech_Applied Mechanics_SEM II_Feb 2017.PDF",
      "FE-BTech_Applied Mechanics_SEM II_Feb 2017.Pdf",
    ]) {
      expect(isPaperFile(name)).toBe(true)
    }
  })

  it("rejects directories and files that are not PDFs", () => {
    for (const name of ["/", "notes.docx", "index.html", "paper.pdf/"]) {
      expect(isPaperFile(name)).toBe(false)
    }
  })
})
