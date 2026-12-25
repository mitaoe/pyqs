import path from "node:path"
import { describe, expect, it } from "vitest"
import { SubjectManager } from "@/utils/SubjectManager"
import { parseExamType } from "@/scripts/exam-type"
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

describe("parseExamType", () => {
  const examType = (path: string) =>
    parseExamType(
      encodeURI(`/DigitalLibrary/Old Question Papers/B Tech (Autonomy)/${path}`),
      path.slice(path.lastIndexOf("/") + 1),
    )

  it("reads an exam name between underscores before the month", () => {
    expect(
      examType("2 0 2 6/FY BTECH 2026/MAR 2026/FY Btech_CV_Applied Mechanics_MSE_MAR 2026.pdf"),
    ).toBe("MSE")
    expect(
      examType(
        "2 0 1 8/S Y/MAR 2018/I T/SY_In Sem_Applied Mathematics_IT-COMP-ENTC-ETX_MAR 2018.pdf",
      ),
    ).toBe("MSE")
    expect(
      examType("2 0 2 6/BTECH 2026/Btech_CS_Human Computer Interaction_ESE_APR 2026.pdf"),
    ).toBe("ESE")
  })

  it("uses an exam name in the folder before the month", () => {
    expect(examType("2 0 1 8/T Y/OCT 2018/Re-exam/Chemical/TY-Heat Transfer_Oct 2018.pdf")).toBe(
      "ESE",
    )
  })

  it("lists the March 2025 and 2026 mid-sems named ESE as mid-sem", () => {
    expect(
      examType(
        "2 0 2 5/MAR 2025/TY Btech ESE MAR 2025/Computer/TY Btech_CS_Predictive Analytics_SEM-VI_MAR 2025.pdf",
      ),
    ).toBe("MSE")
    expect(
      examType(
        "2 0 2 6/SY BTECH 2026/MAR 2026/COMPUTER - IT/SY Btech_IT_Advanced Data Structures_ESE_MAR 2026.pdf",
      ),
    ).toBe("MSE")
    expect(examType("2 0 2 6/BTECH 2026/Btech_ME_Machine Dynamics_ESE_MAR 2026.pdf")).toBe("MSE")
    expect(examType("2 0 2 6/BTECH 2026/Btech_ME_Machine Dyanamics_ESE_APR 2026.pdf")).toBe("ESE")
  })

  it("keeps a re-exam from those March sessions as end-sem", () => {
    expect(examType("2 0 2 6/BTECH 2026/Btech_ME_Machine Dynamics_RE_ESE_MAR 2026.pdf")).toBe("ESE")
    expect(
      examType(
        "2 0 2 5/MAR 2025/TY Btech ESE MAR 2025/Remedial/TY Btech_CS_Compiler Design_MAR 2025.pdf",
      ),
    ).toBe("ESE")
  })

  it("treats July and August as re-exams and November as mid-sem", () => {
    expect(
      examType(
        "2 0 2 6/SY BTECH 2026/AUG 2026/SY Btech_CS_Advanced Data Structures_AUG 2026 (2).pdf",
      ),
    ).toBe("ESE")
    expect(
      examType(
        "2 0 2 3/S Y Btech 2023/SY JUL 2023/MECHANICAL/SY-Btech_ME_Fluid Mechanics_SEM_IV_JUL 2023.pdf",
      ),
    ).toBe("ESE")
    expect(
      examType("2 0 2 2/F Y  2022/NOV 2022/FY Btech_AS_Mathematics I_SEM -I_NOV 2022.pdf"),
    ).toBe("MSE")
  })

  it("follows the exam a year group sat in that session", () => {
    expect(
      examType(
        "2 0 2 4/TY BTECH 2024/TY Btech FEB 2024/COMPUTER - IT/TY Btech_CS_Compiler Design_SEM -VI_FEB 2024.pdf",
      ),
    ).toBe("MSE")
    expect(
      examType(
        "2 0 2 4/SY BTECH 2024/SY Btech FEB 2024/CHEMICAL/SY Btech_CH_Applied Mathematics_SEM - III_FEB 2024.pdf",
      ),
    ).toBe("ESE")
    expect(
      examType("2 0 1 7/S Y/JUL 2017/S Y B Tech_Computer Network Technology_SEM III_JUL 2017.pdf"),
    ).toBe("MSE")
    expect(examType("2 0 1 7/S Y/OCT 2017/SY B Tech_Analog Electronics_SEM III_OCT 2017.pdf")).toBe(
      "ESE",
    )
    expect(examType("2 0 1 9/F Y/FY_Physics_APR 2019.pdf")).toBe("MSE")
    expect(examType("2 0 1 7/F Y/F Y B Tech MAR/FE-BTech_Physics_SEM II_Mar 2017.PDF")).toBe("MSE")
  })

  it("trusts the folder month when the file name has another one", () => {
    expect(
      examType(
        "2 0 2 3/T Y Btech 2023/TY FEB 2023/ENTC - ETX/TY-Btech_EX_Project Management_SEM -V_MAY 2023.pdf",
      ),
    ).toBe("ESE")
    expect(
      examType("2 0 2 4/BTECH 2024/Btech MAY 2024/Btech_CV_Bulding Services_SEM-VIII_OCT 2019.pdf"),
    ).toBe("ESE")
  })

  it("does not mistake words in a subject for an exam name", () => {
    expect(
      examType(
        "2 0 2 3/Btech 2023/BTech SEP 2023/MECHANICAL/Btech_ME_Product Life Cycle Management_SEM - VII_SEP 2023.pdf",
      ),
    ).toBe("MSE")
    expect(
      examType(
        "2 0 2 4/TY BTECH 2024/TY Btech JUN 2024/TY Btech_CV_Unit Operations For Liquid Waste Treatment_SEM-VI_JUNE 2024.pdf",
      ),
    ).toBe("ESE")
  })

  it("leaves a paper with no exam name or month as unknown", () => {
    expect(examType("2 0 1 9/S Y/SY_Environmental Science_2018-19.pdf")).toBe("Unknown")
  })
})

describe("subject classification data", () => {
  const dataDir = path.resolve(process.cwd(), "data")

  it("gives a listed file its subject without affecting files with similar names", async () => {
    const manager = new SubjectManager(dataDir)
    await manager.initialize()
    const url = (file: string) => `http://43.227.20.36:82/DigitalLibrary/${file}`

    for (const [file, variation] of Object.entries(manager.getFileSubjects())) {
      expect(manager.isExcluded(url(file)), file).toBe(false)
      expect(manager.getSubjectForFile(url(file))?.subject, file).toBe(variation)
    }
    expect(
      manager.getSubjectForFile(url("2%200%201%209/S%20Y/IT/SY_IT_Backlog_DEC%202019.pdf")),
    ).toEqual({ subject: "COMPUTER NETWORK TECHNOLOGY", standardSubject: "Computer Networks" })
    expect(
      manager.getSubjectForFile(
        url(
          "2%200%202%204/SY%20BTECH%202024/SY%20Btech%20MSE%20OCT-NOV%202024/Chemical/SY%20Btech_CH_Chemical%20Engineering%20Thermodynamics_SEM-III_OCT%202024.pdf",
        ),
      ),
    ).toBeNull()
  })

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
