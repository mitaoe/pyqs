import { describe, expect, it } from "vitest"
import {
  listFromKeys,
  loadUnlistableKeys,
  relativeFolder,
  toCatalogUrl,
} from "@/scripts/unlistable"
import saved from "../../data/unlistable-papers.json"

const BASE_URL =
  "http://43.227.20.36:82/DigitalLibrary/Old%20Question%20Papers/B%20Tech%20(Autonomy)/"
const BASE_PATH = "/DigitalLibrary/Old Question Papers/B Tech (Autonomy)/"

const KEYS = [
  "2 0 1 8/T Y/OCT 2018/Re-exam/E&TC/TY_Analog Communication_Oct 2018.pdf",
  "2 0 1 8/T Y/OCT 2018/Re-exam/E&TC/TY_Microcontroller & Application_Oct 2018.pdf",
  "2 0 1 9/Btech/E&TC/BE_ENTC_Machine Learning_Dec 2019.pdf",
  "2 0 2 4/DSY MSE OCT 2024/E&TC and ETX/DSY Btech_ET_Data Analytics_SEM-III_OCT 2024.pdf",
]

const RE_EXAM_FOLDER = `${BASE_URL}2%200%201%208/T%20Y/OCT%202018/Re-exam/`

describe("relativeFolder", () => {
  it("gives the same folder for E&TC and E%26TC", () => {
    expect(relativeFolder(`${RE_EXAM_FOLDER}E&TC/`, BASE_URL)).toBe(
      "2 0 1 8/T Y/OCT 2018/Re-exam/E&TC/",
    )
    expect(relativeFolder(`${RE_EXAM_FOLDER}E%26TC/`, BASE_URL)).toBe(
      "2 0 1 8/T Y/OCT 2018/Re-exam/E&TC/",
    )
  })

  it("ends with a slash even when the URL does not", () => {
    expect(relativeFolder(`${RE_EXAM_FOLDER}E%26TC`, BASE_URL)).toBe(
      "2 0 1 8/T Y/OCT 2018/Re-exam/E&TC/",
    )
  })

  it("returns null outside the base or for a bad URL", () => {
    expect(
      relativeFolder("http://43.227.20.36:82/DigitalLibrary/Other/E%26TC/", BASE_URL),
    ).toBeNull()
    expect(relativeFolder("http://example.com" + BASE_PATH + "E%26TC/", BASE_URL)).toBeNull()
    expect(relativeFolder("not a url", BASE_URL)).toBeNull()
  })
})

describe("toCatalogUrl", () => {
  it("keeps a literal & and encodes spaces as %20", () => {
    expect(toCatalogUrl(KEYS[1], BASE_URL)).toBe(
      "http://43.227.20.36:82/DigitalLibrary/Old%20Question%20Papers/B%20Tech%20(Autonomy)/2%200%201%208/T%20Y/OCT%202018/Re-exam/E&TC/TY_Microcontroller%20&%20Application_Oct%202018.pdf",
    )
  })

  it("keeps the commas and semicolons the college server leaves in its links", () => {
    expect(toCatalogUrl("a b/c,d;e&f.pdf", BASE_URL)).toBe(`${BASE_URL}a%20b/c,d;e&f.pdf`)
  })

  it.each(KEYS)("points at the key %s", (key) => {
    const url = toCatalogUrl(key, BASE_URL)
    expect(decodeURIComponent(new URL(url).pathname)).toBe(BASE_PATH + key)
  })
})

describe("listFromKeys", () => {
  it("lists the files of an E&TC folder the same way for both spellings", () => {
    const withAmpersand = listFromKeys(`${RE_EXAM_FOLDER}E&TC/`, BASE_URL, KEYS)
    const encoded = listFromKeys(`${RE_EXAM_FOLDER}E%26TC/`, BASE_URL, KEYS)

    expect(encoded).toEqual(withAmpersand)
    expect(withAmpersand).toEqual([
      {
        name: "TY_Analog Communication_Oct 2018.pdf",
        isDirectory: false,
        path: toCatalogUrl(KEYS[0], BASE_URL),
      },
      {
        name: "TY_Microcontroller & Application_Oct 2018.pdf",
        isDirectory: false,
        path: toCatalogUrl(KEYS[1], BASE_URL),
      },
    ])
  })

  it("handles a folder name with spaces", () => {
    const items = listFromKeys(
      `${BASE_URL}2%200%202%204/DSY%20MSE%20OCT%202024/E%26TC%20and%20ETX/`,
      BASE_URL,
      KEYS,
    )

    expect(items.map((item) => item.name)).toEqual([
      "DSY Btech_ET_Data Analytics_SEM-III_OCT 2024.pdf",
    ])
  })

  it("collapses whitespace in names but keeps the key in the URL", () => {
    const key = "2 0 1 9/Btech/E&TC/BE_ENTC_Digital  Image Processing_OCT  2019.pdf"
    const [item] = listFromKeys(`${BASE_URL}2%200%201%209/Btech/E%26TC/`, BASE_URL, [key])

    expect(item.name).toBe("BE_ENTC_Digital Image Processing_OCT 2019.pdf")
    expect(item.path).toContain("Digital%20%20Image")
  })

  it("lists each deeper folder once", () => {
    const items = listFromKeys(`${BASE_URL}2%200%201%208/T%20Y/OCT%202018/`, BASE_URL, KEYS)

    expect(items).toEqual([
      {
        name: "Re-exam",
        isDirectory: true,
        path: `${RE_EXAM_FOLDER}`,
      },
    ])
  })

  it("ignores keys outside the folder and unknown folders", () => {
    expect(listFromKeys(`${BASE_URL}2%200%201%209/S%20Y/E%26TC/`, BASE_URL, KEYS)).toEqual([])
    expect(
      listFromKeys("http://43.227.20.36:82/DigitalLibrary/Other/E%26TC/", BASE_URL, KEYS),
    ).toEqual([])
    expect(listFromKeys(`${RE_EXAM_FOLDER}E%26TC/`, BASE_URL, [])).toEqual([])
  })

  it("never synthesises the top level when the root listing is refused", () => {
    expect(listFromKeys(BASE_URL, BASE_URL, KEYS)).toEqual([])
  })
})

describe("loadUnlistableKeys", () => {
  it("reads the saved keys for folders the server refuses to list", () => {
    expect(loadUnlistableKeys()).toEqual(saved)
  })
})
