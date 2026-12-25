import { readStorage, writeStorage } from "@/lib/browser-storage"
import { CacheManager, CacheConfig, CacheStats, PdfCacheEntry } from "./types"
import { getCacheDatabase } from "./database"

const DEFAULT_CONFIG: CacheConfig = {
  maxStorageMb: 200,
  cacheDurationHours: 24 * 365,
}

const BYTES_PER_MB = 1024 * 1024
const MS_PER_HOUR = 60 * 60 * 1000
const SIZES_KEY = "pdf-cache-sizes"

function readSavedSizes(): Map<string, number> {
  try {
    return new Map(Object.entries(JSON.parse(readStorage(SIZES_KEY) ?? "{}")))
  } catch {
    return new Map()
  }
}

const sum = (sizes: Map<string, number>) => [...sizes.values()].reduce((a, b) => a + b, 0)

export class SimpleCacheManager implements CacheManager {
  private db = getCacheDatabase()
  private config = DEFAULT_CONFIG

  private get maxBytes(): number {
    return this.config.maxStorageMb * BYTES_PER_MB
  }

  private isExpired(entry: PdfCacheEntry): boolean {
    return Date.now() > entry.cachedAt.getTime() + this.config.cacheDurationHours * MS_PER_HOUR
  }

  async storePdf(
    url: string,
    data: ArrayBuffer,
    fileName: string,
    subject: string,
    year: string,
  ): Promise<void> {
    try {
      const sizes = await this.getSizesOldestFirst()
      const excessBytes = sum(sizes) + data.byteLength - this.maxBytes
      if (excessBytes > 0) {
        await this.evictLeastRecentlyUsed(sizes, excessBytes)
      }

      await this.db.storePdf({
        id: url,
        url,
        fileName,
        data,
        subject,
        year,
        cachedAt: new Date(),
        lastAccessed: new Date(),
        size: data.byteLength,
      })
    } catch (error) {
      console.error("Cache store failed:", error)
    }
  }

  async getPdf(url: string): Promise<ArrayBuffer | null> {
    try {
      const entry = await this.db.getPdf(url)
      if (!entry) return null

      if (this.isExpired(entry)) {
        await this.db.deletePdf(entry.id)
        return null
      }

      entry.lastAccessed = new Date()
      await this.db.storePdf(entry)
      return entry.data
    } catch (error) {
      console.error("Cache get failed:", error)
      return null
    }
  }

  async hasPdf(url: string): Promise<boolean> {
    try {
      return await this.db.hasPdf(url)
    } catch (error) {
      console.error("Cache lookup failed:", error)
      return false
    }
  }

  async removePdf(url: string): Promise<void> {
    try {
      await this.db.deletePdf(url)
    } catch (error) {
      console.error("Cache remove failed:", error)
    }
  }

  async clearAllCache(): Promise<void> {
    try {
      await this.db.clearAll()
    } catch (error) {
      console.error("Cache clear failed:", error)
    }
  }

  async getCacheStats(): Promise<CacheStats> {
    try {
      const sizes = await this.getSizesOldestFirst()
      const totalSizeBytes = sum(sizes)

      return {
        totalSizeBytes,
        totalPapers: sizes.size,
        availableSpaceBytes: Math.max(0, this.maxBytes - totalSizeBytes),
      }
    } catch (error) {
      console.error("Cache stats failed:", error)
      return { totalSizeBytes: 0, totalPapers: 0, availableSpaceBytes: this.maxBytes }
    }
  }

  private async getSizesOldestFirst(): Promise<Map<string, number>> {
    const ids = await this.db.getIdsOldestFirst()
    const saved = readSavedSizes()
    const sizes = new Map<string, number>()
    for (const id of ids) {
      sizes.set(id, saved.get(id) ?? (await this.db.getPdfById(id))?.size ?? 0)
    }
    writeStorage(SIZES_KEY, JSON.stringify(Object.fromEntries(sizes)))
    return sizes
  }

  private async evictLeastRecentlyUsed(
    sizes: Map<string, number>,
    requiredBytes: number,
  ): Promise<void> {
    try {
      let freedBytes = 0
      for (const [id, size] of sizes) {
        if (freedBytes >= requiredBytes) break
        await this.db.deletePdf(id)
        freedBytes += size
      }
    } catch (error) {
      console.error("Cache cleanup failed:", error)
    }
  }

  formatBytes(bytes: number): string {
    if (bytes === 0) return "0 B"
    const k = 1024
    const sizes = ["B", "KB", "MB", "GB"]
    const i = Math.floor(Math.log(bytes) / Math.log(k))
    return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + " " + sizes[i]
  }
}

let cacheManager: SimpleCacheManager | null = null

export function getCacheManager(): SimpleCacheManager {
  cacheManager ??= new SimpleCacheManager()
  return cacheManager
}
