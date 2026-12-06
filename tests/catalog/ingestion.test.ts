import path from "node:path"
import { describe, expect, it } from "vitest"
import { SubjectManager } from "@/utils/SubjectManager"
import { getMaxCatalogYear, parseCatalogYear } from "@/scripts/year"

describe("parseCatalogYear", () => {
  it("extracts spaced and encoded academic years up to 2026 and beyond", () => {
    expect(
      parseCatalogYear(
        "/DigitalLibrary/Old Question Papers/B Tech (Autonomy)/2 0 2 6/FY BTECH 2026/paper.pdf",
        "paper.pdf",
        "2016",
        "2027",
      ),
    ).toBe("2026")

    expect(
      parseCatalogYear(
        "http://43.227.20.36:82/DigitalLibrary/Old%20Question%20Papers/B%20Tech%20(Autonomy)/2%200%202%206/MTECH/paper.pdf",
        "paper.pdf",
        "2016",
        "2027",
      ),
    ).toBe("2026")
  })

  it("falls back to the filename year and enforces bounds", () => {
    expect(
      parseCatalogYear(
        "/DigitalLibrary/misc/",
        "FY Btech_Design Thinking_ESE_MAY 2026.pdf",
        "2016",
        "2027",
      ),
    ).toBe("2026")
    expect(parseCatalogYear("/2 0 1 5/paper.pdf", "paper_2015.pdf", "2016", "2027")).toBeNull()
    expect(parseCatalogYear("/2 0 1 5/paper.pdf", "paper_2015.pdf", "2000", "2027")).toBe("2015")
    expect(parseCatalogYear("/2 0 9 9/paper.pdf", "paper_2099.pdf", "2016", "2027")).toBeNull()
  })

  it("computes max supported year relative to the current year", () => {
    expect(getMaxCatalogYear(new Date("2026-12-06T00:00:00Z"))).toBe("2027")
    expect(getMaxCatalogYear(new Date("2027-01-15T00:00:00Z"))).toBe("2028")
  })
})

describe("subject classification data", () => {
  const dataDir = path.resolve(process.cwd(), "data")

  it("keeps every variation mapped to a defined subject with unique standard names", async () => {
    const manager = new SubjectManager(dataDir)
    await manager.initialize()

    const subjects = manager.getSubjects()
    const variations = manager.getVariations()

    const seenNames = new Set<string>()
    for (const [key, entry] of Object.entries(subjects)) {
      const normalized = entry.standard.trim().toLowerCase()
      expect(normalized.length, `Empty standard name for ${key}`).toBeGreaterThan(0)
      expect(seenNames.has(normalized), `Duplicate standard name ${entry.standard}`).toBe(false)
      seenNames.add(normalized)
    }

    for (const [variation, subjectKey] of Object.entries(variations)) {
      expect(subjects[subjectKey], `Missing subject ${subjectKey} for ${variation}`).toBeDefined()
    }
  })
})
