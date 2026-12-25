import { describe, expect, it } from "vitest"
import { sameNameLabels } from "@/features/catalog/same-name-labels"

const LIBRARY =
  "https://mitaoe-pyqs.c122.workers.dev/DigitalLibrary/Old%20Question%20Papers/B%20Tech%20(Autonomy)"

const papersAt = (...paths: string[]) =>
  paths.map((path) => ({
    url: `${LIBRARY}/${path}`,
    fileName: decodeURIComponent(path.split("/").pop()!).replace(/\s+/g, " "),
  }))

const labelsFor = (...paths: string[]) => [...sameNameLabels(papersAt(...paths)).values()]

describe("sameNameLabels", () => {
  it("tells a re-exam from the regular exam by folder", () => {
    expect(
      labelsFor(
        "2%200%201%206/DEC%20Re%20Exam/FE-BTech_Chemistry_SEM%20I_DEC%202016.pdf",
        "2%200%201%206/F%20Y%20B%20Tech%20DEC%202016/FE-BTech_Chemistry_SEM%20I_DEC%202016.pdf",
      ),
    ).toEqual(["DEC Re Exam", "FY BTech DEC 2016"])
  })

  it("tidies spaced letters and underscores in folder names", () => {
    expect(
      labelsFor(
        "2%200%201%207/S%20Y/AUG%202017/ENTC_ETX/Maths.pdf",
        "2%200%201%207/S%20Y/AUG%202017/I%20T/Maths.pdf",
      ),
    ).toEqual(["ENTC ETX", "IT"])
  })

  it("uses a parent folder when the last folders have the same name", () => {
    const file = "SY%20Btech_CH_Applied%20Mathematics_SEM%20-%20III_OCT%202023.pdf"
    expect(
      labelsFor(
        `2%200%202%203/S%20Y%20Btech%202023/SY%20OCT%202023/CHEMICAL/${file}`,
        `2%200%202%204/SY%20BTECH%202024/SY%20Btech%20FEB%202024/CHEMICAL/${file}`,
      ),
    ).toEqual(["SY OCT 2023", "SY Btech FEB 2024"])
  })

  it("compares folders at the same level when one paper is filed deeper", () => {
    const file = "TY-Btech_CV_Concrete%20Technology_SEM_V_JUN%202023.pdf"
    expect(
      labelsFor(
        `2%200%202%203/T%20Y%20Btech%202023/TY%20JUL%202023/${file}`,
        `2%200%202%203/T%20Y%20Btech%202023/TY%20JUN%202023/CIVIL/${file}`,
      ),
    ).toEqual(["TY JUL 2023", "TY JUN 2023"])
  })

  it("uses the last folders when one paper is filed inside the other's folder", () => {
    const file = "TY_Project%20Management_Oct%202018.pdf"
    expect(
      labelsFor(
        `2%200%201%208/T%20Y/OCT%202018/Re-exam/${file}`,
        `2%200%201%208/T%20Y/OCT%202018/${file}`,
      ),
    ).toEqual(["Re-exam", "OCT 2018"])
  })

  it("numbers papers in the same folder", () => {
    const folder = "2%200%202%205/JAN%202025/FY%20Btech%20JAN%202025"
    expect(
      labelsFor(
        `${folder}/FY%20Btech_Science%20of%20%20Nature_SEM-I_JAN%202025.pdf`,
        `${folder}/FY%20Btech_Science%20of%20Nature_SEM-I_JAN%202025.pdf`,
      ),
    ).toEqual(["Paper 1 of 2", "Paper 2 of 2"])
  })

  it("numbers papers when a folder name would only repeat the year", () => {
    const file = "BTech_COMP_Digital%20Forenscis_SEM-VIII_May%202021.pdf"
    expect(
      labelsFor(
        `2%200%202%202/Btech%202022/Btech%20JUN%20JUL%202022/COMPUTER_IT/${file}`,
        `2%200%202%202/${file}`,
      ),
    ).toEqual(["Paper 1 of 2", "Paper 2 of 2"])
  })

  it("leaves out papers whose file name is not shared, and repeated URLs", () => {
    const [chemistry, physics] = papersAt("DEC%202018/Chemistry.pdf", "DEC%202018/Physics.pdf")
    expect(sameNameLabels([chemistry, physics, chemistry]).size).toBe(0)
  })
})
