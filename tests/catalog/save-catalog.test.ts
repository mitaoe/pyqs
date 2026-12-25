import mongoose from "mongoose"
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest"
import { createMongoSource } from "@/features/catalog/server/mongo-source"
import type { CatalogSnapshot } from "@/features/catalog/types"
import Directory from "@/models/Directory"
import PYQ from "@/models/Paper"
import {
  assertCompleteCrawl,
  isDirectoryListing,
  replaceCatalog,
  replaceDirectory,
} from "@/scripts/save-catalog"
import fixture from "../fixtures/catalog.json"

const MONGODB_TEST_URI = process.env.MONGODB_TEST_URI

describe("isDirectoryListing", () => {
  it("accepts a folder page from the college server, even an empty one", () => {
    expect(
      isDirectoryListing(
        '<pre><A HREF="/DigitalLibrary/">[To Parent Directory]</A><br><br></pre><hr>',
      ),
    ).toBe(true)
  })

  it("rejects any other page", () => {
    expect(isDirectoryListing("<html><body>Service unavailable</body></html>")).toBe(false)
    expect(isDirectoryListing("")).toBe(false)
  })
})

describe("assertCompleteCrawl", () => {
  it("passes when papers were found and nothing was missed", () => {
    expect(() => assertCompleteCrawl(1, new Set())).not.toThrow()
  })

  it("names every path that could not be read", () => {
    const missed = new Set(["http://college/a/", "http://college/b/"])
    expect(() => assertCompleteCrawl(100, missed)).toThrow(
      "could not be read (2):\n  http://college/a/\n  http://college/b/",
    )
  })

  it("fails when no papers were found", () => {
    expect(() => assertCompleteCrawl(0, new Set())).toThrow("found no papers")
  })

  it("names what was not saved", () => {
    expect(() => assertCompleteCrawl(0, new Set(), "directory tree")).toThrow(
      "The directory tree was not saved",
    )
  })
})

describe.skipIf(!MONGODB_TEST_URI)("replaceCatalog", () => {
  const { papers, ...meta } = fixture.meta
  let mongo: ReturnType<typeof createMongoSource>

  function catalog(subject: string, overrides: Partial<CatalogSnapshot> = {}): CatalogSnapshot {
    return {
      papers,
      meta: { ...meta, standardSubjects: [subject] },
      stats: { ...fixture.stats, lastUpdated: new Date() },
      ...overrides,
    }
  }

  beforeAll(() => {
    const uri = new URL(MONGODB_TEST_URI!)
    uri.pathname = "/pyqs-save-test"
    mongo = createMongoSource(uri.href)
  })

  beforeEach(async () => {
    await mongo.readSubjectNames().catch(() => null)
    await PYQ.deleteMany({})
  })

  afterAll(() => mongoose.disconnect())

  it("creates the catalog in an empty database", async () => {
    await replaceCatalog(catalog("First"))

    expect(await mongo.readSubjectNames()).toEqual(["First"])
    expect((await mongo.readSnapshot()).papers).toEqual(papers)
  })

  it("leaves one document after replacing a catalog", async () => {
    await replaceCatalog(catalog("Old"))
    await replaceCatalog(catalog("New"))

    expect(await mongo.readSubjectNames()).toEqual(["New"])
    expect(await PYQ.countDocuments()).toBe(1)
  })

  it("keeps the old catalog when the new one is invalid or over MongoDB's 16 MB limit", async () => {
    await replaceCatalog(catalog("Old"))
    const unnamed = { ...papers[0], fileName: "" }
    const huge = { ...papers[0], fileName: "x".repeat(17 * 1024 * 1024) }

    await expect(replaceCatalog(catalog("Invalid", { papers: [unnamed] }))).rejects.toThrow(
      "fileName",
    )
    await expect(replaceCatalog(catalog("Huge", { papers: [huge] }))).rejects.toThrow()

    expect(await mongo.readSubjectNames()).toEqual(["Old"])
    expect((await mongo.readSnapshot()).papers).toEqual(papers)
  })

  it("always serves a full catalog while it is being replaced", async () => {
    await replaceCatalog(catalog("Version 0"))
    let replacing = true
    const paperCounts = new Set<number>()

    async function read() {
      while (replacing) {
        paperCounts.add((await mongo.readSnapshot()).papers.length)
      }
    }

    async function replace() {
      for (let version = 1; version <= 20; version++) {
        await replaceCatalog(catalog(`Version ${version}`))
      }
    }

    await Promise.all([replace().finally(() => (replacing = false)), read(), read()])

    expect([...paperCounts]).toEqual([papers.length])
    expect(await mongo.readSubjectNames()).toEqual(["Version 20"])
  })
})

describe.skipIf(!MONGODB_TEST_URI)("replaceDirectory", () => {
  function tree(folder: string) {
    const meta = { years: [], branches: [], examTypes: [], semesters: [] }
    return {
      structure: { name: "root", children: { [folder]: { name: folder, children: {} } } },
      meta,
      stats: { totalFiles: 1, totalDirectories: 1 },
      lastUpdated: new Date(),
    }
  }

  async function storedFolders() {
    const docs = await Directory.find().lean<ReturnType<typeof tree>[]>()
    return docs.map((doc) => Object.keys(doc.structure.children))
  }

  beforeAll(async () => {
    const uri = new URL(MONGODB_TEST_URI!)
    uri.pathname = "/pyqs-directory-test"
    await mongoose.connect(uri.href)
  })

  beforeEach(async () => {
    await Directory.deleteMany({})
  })

  afterAll(() => mongoose.disconnect())

  it("leaves one document after replacing a tree", async () => {
    await replaceDirectory(tree("Old"))
    await replaceDirectory(tree("New"))

    expect(await storedFolders()).toEqual([["New"]])
  })

  it("keeps the old tree when the new one is over MongoDB's 16 MB limit", async () => {
    await replaceDirectory(tree("Old"))

    await expect(replaceDirectory(tree("x".repeat(9 * 1024 * 1024)))).rejects.toThrow()

    expect(await storedFolders()).toEqual([["Old"]])
  })
})
