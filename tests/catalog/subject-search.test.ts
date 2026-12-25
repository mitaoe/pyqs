import { describe, expect, it } from "vitest"
import subjectData from "../../data/subjects.json"
import { searchSubjects } from "@/features/catalog/subject-search"

const SUBJECTS = Object.values(subjectData).map((subject) => subject.standard)

const OS = ["Operating System", "Operating System Administration", "Operating System Design"]
const MATHS = [
  "Calculus and Differential Equations",
  "Statistics and Integral Calculus",
  "Applied Mathematics",
  "Computing and Higher Mathematics",
]

const BEST_MATCHES: [query: string, expected: string[]][] = [
  ["os", OS],
  ["operating systems", OS],
  ["opearting", OS],
  ["  Operating    SYSTEM ", OS],
  ["cn", ["Computer Networks"]],
  ["c.n.", ["Computer Networks"]],
  ["dbms", ["Database Management System"]],
  ["databse", ["Database Management System"]],
  ["dsa", ["Data Structures", "Advanced Data Structures", "Digital Systems and Applications"]],
  ["ds", ["Data Structures", "Design of Structures", "Discrete Structures", "Distributed Systems"]],
  ["data structure ", ["Data Structures", "Advanced Data Structures"]],
  ["m1", ["Calculus and Differential Equations"]],
  ["M-1", ["Calculus and Differential Equations"]],
  ["mathematics i", ["Calculus and Differential Equations"]],
  ["m2", ["Statistics and Integral Calculus"]],
  ["mathematics ii", ["Statistics and Integral Calculus"]],
  ["m3", ["Applied Mathematics"]],
  ["M-3", ["Applied Mathematics"]],
  ["mathematics iii", ["Applied Mathematics"]],
  ["maths", MATHS],
  ["mathematics", MATHS],
  ["applied maths", ["Applied Mathematics"]],
  ["thermo", ["Chemical Engineering Thermodynamics"]],
  ["thermodynamcis", ["Chemical Engineering Thermodynamics"]],
  ["toc", ["Theory of Computation"]],
  ["coa", ["Computer Organization and Architecture"]],
  ["daa", ["Design and Analysis of Algorithms"]],
  ["aiml", ["Artificial Intelligence and Machine Learning"]],
  ["ai", ["Artificial Intelligence", "AI In Robotics"]],
  ["ml", ["Machine Learning"]],
  ["machne learning", ["Machine Learning"]],
  ["se", ["Software Engineering"]],
  ["oot", ["Object Oriented Technology"]],
  ["oop", ["Object Oriented Technology"]],
  ["pdci", ["Process Dynamics Control and Instrumentation"]],
  ["lpsoc", ["Low Power SOC Architecture and Applications"]],
  ["eg", ["Engineering Graphics"]],
  ["signal and systems", ["Signals and Systems"]],
  ["signals & system", ["Signals and Systems"]],
  ["electronics devices", ["Electronic Devices and Circuits"]],
  ["desing of steel", ["Design of Steel Structures"]],
  ["e-vehicles", ["Autotronics and E Vehicles"]],
  ["4.0", ["Introduction to Industrial IOT 4.0"]],
  ["comp", ["Compiler Design"]],
  ["struct", ["Structural Analysis", "Advanced Data Structures", "Data Structures"]],
  ["chemistry", ["Advanced Chemistry", "Applied Chemistry", "Engineering Chemistry"]],
  ["enviroment", ["Environment Engineering", "Environmental Science"]],
]

const NO_MATCHES = [
  "",
  "   ",
  "..",
  "python",
  "java",
  "biology",
  "history",
  "french",
  "accounting",
  "music",
  "xqzvbn",
  "m4",
  "bee",
  "operating biology",
]

describe("searchSubjects", () => {
  it.each(BEST_MATCHES)("puts the best matches for %j first", (query, expected) => {
    expect(searchSubjects(SUBJECTS, query).slice(0, expected.length)).toEqual(expected)
  })

  it.each(NO_MATCHES)("finds nothing for %j", (query) => {
    expect(searchSubjects(SUBJECTS, query)).toEqual([])
  })

  it("puts every subject first for its own name", () => {
    expect(SUBJECTS).toHaveLength(251)
    for (const subject of SUBJECTS) {
      expect(searchSubjects(SUBJECTS, subject)[0]).toBe(subject)
    }
  })

  it("keeps matches from the middle of a word below initials", () => {
    const results = searchSubjects(SUBJECTS, "os")
    expect(results.indexOf("Estimation and Costing")).toBeGreaterThan(OS.length - 1)
  })

  it("honours the limit", () => {
    expect(searchSubjects(SUBJECTS, "e")).toHaveLength(10)
    expect(searchSubjects(SUBJECTS, "e", 2)).toHaveLength(2)
  })
})
