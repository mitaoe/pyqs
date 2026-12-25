import { describe, expect, it } from "vitest"
import { namesAnotherCourse, paperFacts, paperRows } from "@/features/catalog/paper-details"

const facts = (fileName: string, year = fileName.match(/20\d\d/)?.[0] ?? "2024") =>
  paperFacts({ fileName, year })

describe("paperFacts", () => {
  it.each([
    ["SY Btech_CS_Data Structures_SEM-IV_MAR 2025.pdf", "CS · Mar · SY · Sem IV"],
    [
      "S.Y.Btech-CV_Geospatial Engineering_SEM-III_Cycle 3_NOV-2017.pdf",
      "Civil · Nov · SY · Sem III · Cycle 3",
    ],
    ["Btech_ME_Machine Dynamics_RE_JUL 2026 (2).pdf", "Mech · Jul · B.Tech · Re-exam · (2)"],
    ["FY Mtech_CS_Big Data Analytics_SEM -I_JAN 2025.pdf", "CS · Jan · FY M.Tech · Sem I"],
    [
      "SY BTech_AS_Applied Mathematics_SEM III_Mech-Civil-Chem_DEC 2018.pdf",
      "Mech/Civil/Chem · Dec · SY · Sem III",
    ],
    [
      "SY Btech_EL&E&TC_Engineering Informatics_SEM-IV_July 2024.pdf",
      "EL/E&TC · Jul · SY · Sem IV",
    ],
    ["TY Btech_CS_AIML_SEM-V_OCT 2024.pdf", "CS · Oct · TY · Sem V"],
  ])("reads %s", (fileName, expected) => {
    expect(facts(fileName)).toBe(expected)
  })

  it("leaves out what the name does not say", () => {
    expect(facts("TY_Operating System_NOV 2018.pdf")).toBe("Nov · TY")
    expect(facts("BTech_HES_Engineering Economics_May 2022.pdf")).toBe("May · B.Tech")
    expect(facts("SY_Applied Mathematics_IT-COM-ETX-C_Dec 2018.pdf")).toBe("Dec · SY")
    expect(facts("FY Btech_Statistics_ESE_SEP MAY 2026.pdf")).toBeNull()
  })

  it("leaves out class and semester when they contradict each other", () => {
    expect(facts("SY Btech_CS_Compiler Desgin_SEM VI_MAY 2025.pdf")).toBe("CS · May")
  })

  it("prints the year next to the month only when it is not the catalog year", () => {
    expect(facts("Btech_CV_Building Services_SEM-VII_OCT 2019.pdf", "2023")).toBe(
      "Civil · Oct 2019 · B.Tech · Sem VII",
    )
  })

  it("needs two facts", () => {
    expect(facts("TY_Machine Design (2).pdf")).toBeNull()
  })
})

describe("namesAnotherCourse", () => {
  it.each([
    ["TY_CS_Computability Theory_DEC 2018.pdf", "Theory of Computation"],
    ["SY_IT_Computer Network Technology_SEM III_OCT 2018.pdf", "Computer Networks"],
    ["SY Btech_CS_Applied Numerical Methods_SEM-III_OCT 2024.pdf", "Applied Mathematics"],
    ["FY_Btech_Mathematics II_SEM II_MAR 2025.pdf", "Mathematics I"],
  ])("tells %s apart from %s", (fileName, subject) => {
    expect(namesAnotherCourse(fileName, subject)).toBe(true)
  })

  it.each([
    ["TY Btech_CS_Thoery of Computation_SEM -V_SEP 2022 (2).pdf", "Theory of Computation"],
    ["SY Btech_CH_Material and Energy Balance_SEM-III_OCT 2024.pdf", "Material & Energy Balances"],
    [
      "S.Y.Btech-ET_Data and File Structrures_SEM-III-Cycle 2_OCT-2017.pdf",
      "Data and File Structures",
    ],
    ["SY_COMP-IT_Applied Mathematics_MAR 2019.pdf", "Applied Mathematics"],
    ["TY_Machine Design.pdf", "Machine Design"],
  ])("takes %s as %s", (fileName, subject) => {
    expect(namesAnotherCourse(fileName, subject)).toBe(false)
  })
})

describe("paperRows", () => {
  const paper = (fileName: string, examType = "ESE", url = fileName) => ({
    fileName,
    url,
    year: "2026",
    examType,
    standardSubject: "Heat Transfer",
  })
  const rows = (...papers: ReturnType<typeof paper>[]) => [...paperRows(papers, new Map()).values()]

  it("adds the file name only to papers whose facts match another", () => {
    expect(
      rows(
        paper("SY Btech_CH_Heat Transfer_MAY 2026.pdf"),
        paper("SY Btech_CH_Heat Tranfer_MAY 2026.pdf"),
        paper("SY Btech_ME_Heat Transfer_MAY 2026.pdf"),
      ),
    ).toEqual([
      { summary: "Chem · May · SY", fileName: "SY Btech_CH_Heat Transfer_MAY 2026.pdf" },
      { summary: "Chem · May · SY", fileName: "SY Btech_CH_Heat Tranfer_MAY 2026.pdf" },
      { summary: "Mech · May · SY", fileName: undefined },
    ])
  })

  it("keeps rows apart by the same-name label", () => {
    const papers = [
      paper("SY_CH_MAY 2026.pdf", "ESE", "a"),
      paper("SY_CH_MAY 2026.pdf", "ESE", "b"),
    ]
    const labels = new Map([
      ["a", "Regular"],
      ["b", "Backlog"],
    ])

    expect([...paperRows(papers, labels).values()].map((row) => row.fileName)).toEqual([
      undefined,
      undefined,
    ])
  })

  it("never shows ESE beside an MSE chip", () => {
    expect(
      rows(paper("SY Btech_CH_Heat Transfer Design_ESE_MAR 2026.pdf", "MSE"))[0].fileName,
    ).toBe("SY Btech_CH_Heat Transfer Design_MAR 2026.pdf")
  })
})
