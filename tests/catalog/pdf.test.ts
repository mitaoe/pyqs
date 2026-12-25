import { describe, expect, it } from "vitest"
import { isPdfPath } from "@/scripts/pdf"

const FOLDER =
  "http://43.227.20.36:82/DigitalLibrary/Old%20Question%20Papers/B%20Tech%20(Autonomy)/2%200%201%207/"

describe("isPdfPath", () => {
  it("accepts the extension in any capitalisation", () => {
    expect(isPdfPath(`${FOLDER}FE-BTech_Physics_SEM%20II_Feb%202017.PDF`)).toBe(true)
    expect(isPdfPath(`${FOLDER}FE-BTech_Physics_SEM%20II_Feb%202017.pdf`)).toBe(true)
    expect(isPdfPath(`${FOLDER}FE-BTech_Physics_SEM%20II_Feb%202017.Pdf`)).toBe(true)
  })

  it("rejects other files and folders", () => {
    expect(isPdfPath(`${FOLDER}Energy%20Audit.xlsx`)).toBe(false)
    expect(isPdfPath(`${FOLDER}PV%20Table.jpg`)).toBe(false)
    expect(isPdfPath(`${FOLDER}PDF/`)).toBe(false)
    expect(isPdfPath(`${FOLDER}notes_pdf`)).toBe(false)
  })
})
