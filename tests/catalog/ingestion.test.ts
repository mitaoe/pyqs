import path from "node:path"
import { describe, expect, it } from "vitest"
import { SubjectManager } from "@/utils/SubjectManager"
import { getMaxCatalogYear, parseCatalogYear } from "@/utils/year"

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

  it("classifies 2025/2026 subjects accurately without short-token collisions", async () => {
    const manager = new SubjectManager(dataDir)
    await manager.initialize()

    const cases: Array<[string, string]> = [
      ["FY Btech_Design Thinking_ESE_MAY 2026", "Design Thinking"],
      ["SY Btech_DS_Data Warehousing_SEM-III_DEC 2025", "Data Warehousing"],
      ["SY Btech_IT_Data Communication_SEM-III_DEC 2025", "Data Communication"],
      [
        "TY Btech_SE_Software Architecture Design_SEM-V_DEC 2025",
        "Software Architecture and Design",
      ],
      ["TY Btech_SE_Software Project Managment_ESE_MAY 2026", "Software Project Management"],
      ["TY Btech_SE_Software Testing_ESE_MAR 2026", "Software Testing"],
      [
        "Btech_EX_Battery Management Systems for EV_RE_JUL 2026",
        "Battery Management Systems for EV",
      ],
      ["Btech_ET_Electronics Engineerin_RE_JUL 2026", "Electronics Engineering"],
      [
        "FY Mtech_Cloud Application Development and Management_ESE_MAY 2026",
        "Cloud Application Development and Management",
      ],
      ["SY Btech_CH_Applied Chemistry_SEM-IV_MAR 2025", "Engineering Chemistry"],
      [
        "TY Btech_CV_Design of Reinforced Concrete Structure_SEM-VI_MAR 2025",
        "Design of Reinforced Concrete Structures",
      ],
      [
        "TY Btech_CH_Energy Modelling and Simulation_SEM-VI_MAR 2025",
        "Energy System Analysis and Modeling",
      ],
      ["SY Btech_CH_Material Energy Balance_SEM-III_DEC 2025", "Material and Energy Balances"],
      ["SY Btech_ME_Strength of Materils_MID SEM_SEP 2025", "Strength of Materials"],
      [
        "TY Btech_HES_Principles and Practices of Management_SEM-V_DEC 2024",
        "Principles and Practices of Management",
      ],
      [
        "FY Mtech_ME_Energy Conservation and Mangement_SEM-III_JAN 2025",
        "Energy Conservation and Management",
      ],
      [
        "FY Mtech_ME_Advanced Thermodynamics and Combustion Technology_SEM -I_JAN 2025",
        "Advanced Thermodynamics and Combustion Technology",
      ],
      ["FY Mtech_Advanced Fluid Mechaniecs_ESE_MAY 2026", "Advanced Fluid Mechanics"],
    ]

    for (const [stem, expectedStandard] of cases) {
      const [topMatch] = manager.getMatchingVariations(stem)
      expect(topMatch?.standard, `Failed match for ${stem}`).toBe(expectedStandard)
    }

    expect(
      manager.isExcluded("2%200%202%206/TY%20BTECH%202026/MAR%202026/F%20table%20at%200.025.pdf"),
    ).toBe(true)
  })
})
