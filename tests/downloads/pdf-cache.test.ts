import { beforeEach, describe, expect, it, vi } from "vitest"
import type { PdfCacheEntry } from "@/features/downloads/pdf-cache/types"

const MB = 1024 * 1024
const entries = new Map<string, PdfCacheEntry>()
const reads: string[] = []

vi.mock("@/features/downloads/pdf-cache/database", () => ({
  getCacheDatabase: () => ({
    storePdf: async (entry: PdfCacheEntry) => void entries.set(entry.id, entry),
    getPdfById: async (id: string) => {
      reads.push(id)
      return entries.get(id) ?? null
    },
    getIdsOldestFirst: async () =>
      [...entries.values()]
        .sort((a, b) => a.lastAccessed.getTime() - b.lastAccessed.getTime())
        .map((entry) => entry.id),
    deletePdf: async (id: string) => void entries.delete(id),
  }),
}))

const { SimpleCacheManager } = await import("@/features/downloads/pdf-cache/manager")

function seed(id: string, megabytes: number, lastAccessed: number) {
  const date = new Date(lastAccessed)
  entries.set(id, {
    id,
    url: id,
    fileName: id,
    data: new ArrayBuffer(0),
    subject: "CN",
    year: "2024",
    cachedAt: date,
    lastAccessed: date,
    size: megabytes * MB,
  })
}

const save = (id: string, megabytes: number, cache = new SimpleCacheManager()) =>
  cache.storePdf(id, new ArrayBuffer(megabytes * MB), id, "CN", "2024")

beforeEach(() => {
  entries.clear()
  reads.length = 0
  const storage = new Map<string, string>()
  vi.stubGlobal("localStorage", {
    getItem: (key: string) => storage.get(key) ?? null,
    setItem: (key: string, value: string) => void storage.set(key, value),
  })
})

describe("saved paper cache", () => {
  it("counts papers saved earlier and reads each of them only once", async () => {
    seed("a", 2, 1)
    seed("b", 3, 2)
    const cache = new SimpleCacheManager()

    expect(await cache.getCacheStats()).toMatchObject({ totalPapers: 2, totalSizeBytes: 5 * MB })
    reads.length = 0
    await save("c", 1, cache)
    await save("d", 1, cache)

    expect(reads).toEqual(["c"])
    expect(await cache.getCacheStats()).toMatchObject({ totalPapers: 4, totalSizeBytes: 7 * MB })
  })

  it("evicts the least recently used papers until the new one fits", async () => {
    seed("recent", 80, 3)
    seed("oldest", 80, 1)
    seed("middle", 30, 2)

    await save("new", 20)

    expect([...entries.keys()].sort()).toEqual(["middle", "new", "recent"])
  })

  it("keeps every paper that still fits", async () => {
    seed("a", 100, 1)
    seed("b", 99, 2)

    await save("c", 1)

    expect([...entries.keys()].sort()).toEqual(["a", "b", "c"])
  })

  it("returns under the limit after saves that overlapped", async () => {
    seed("a", 100, 1)
    seed("b", 96, 2)

    await Promise.all([save("c", 4), save("d", 4)])
    await save("e", 1)

    const stats = await new SimpleCacheManager().getCacheStats()
    expect(stats.totalSizeBytes).toBeLessThanOrEqual(200 * MB)
    expect([...entries.keys()].sort()).toEqual(["b", "c", "d", "e"])
  })

  it("works when localStorage is blocked", async () => {
    vi.stubGlobal("localStorage", undefined)
    vi.spyOn(console, "warn").mockImplementation(() => {})
    seed("a", 150, 1)

    await save("b", 60)

    expect([...entries.keys()]).toEqual(["b"])
  })
})
