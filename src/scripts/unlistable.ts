import fs from "fs"
import path from "path"

export interface ListingItem {
  name: string
  isDirectory: boolean
  path: string
}

export function loadUnlistableKeys(): string[] {
  const file = path.join(process.cwd(), "data", "unlistable-papers.json")
  if (!fs.existsSync(file)) {
    return []
  }

  const keys: unknown = JSON.parse(fs.readFileSync(file, "utf8"))
  if (!Array.isArray(keys) || !keys.every((key) => typeof key === "string")) {
    throw new Error(`${file} must be an array of strings`)
  }
  return keys
}

function decodedUrl(url: string): { origin: string; path: string } | null {
  try {
    const parsed = new URL(url)
    return { origin: parsed.origin, path: decodeURIComponent(parsed.pathname) }
  } catch {
    return null
  }
}

function collapseWhitespace(value: string): string {
  return value.replace(/\s+/g, " ").trim()
}

export function relativeFolder(folderUrl: string, baseUrl: string): string | null {
  const folder = decodedUrl(folderUrl)
  const base = decodedUrl(baseUrl)
  if (!folder || !base || folder.origin !== base.origin) {
    return null
  }

  const basePath = base.path.endsWith("/") ? base.path : base.path + "/"
  if (!folder.path.startsWith(basePath)) {
    return null
  }

  const relative = folder.path.slice(basePath.length)
  return relative === "" || relative.endsWith("/") ? relative : relative + "/"
}

const LITERAL_IN_SERVER_URLS: Record<string, string> = { "%26": "&", "%2C": ",", "%3B": ";" }

export function toCatalogUrl(key: string, baseUrl: string): string {
  return (
    baseUrl +
    key
      .split("/")
      .map((segment) =>
        encodeURIComponent(segment).replace(/%26|%2C|%3B/g, (code) => LITERAL_IN_SERVER_URLS[code]),
      )
      .join("/")
  )
}

export function listFromKeys(folderUrl: string, baseUrl: string, keys: string[]): ListingItem[] {
  const folder = relativeFolder(folderUrl, baseUrl)
  if (!folder) {
    return []
  }

  const items: ListingItem[] = []
  const seenFolders = new Set<string>()

  for (const key of keys) {
    if (!key.startsWith(folder)) {
      continue
    }

    const rest = key.slice(folder.length)
    const slash = rest.indexOf("/")

    if (slash === -1) {
      items.push({
        name: collapseWhitespace(rest),
        isDirectory: false,
        path: toCatalogUrl(key, baseUrl),
      })
      continue
    }

    const childFolder = folder + rest.slice(0, slash + 1)
    if (seenFolders.has(childFolder)) {
      continue
    }
    seenFolders.add(childFolder)
    items.push({
      name: collapseWhitespace(rest.slice(0, slash)),
      isDirectory: true,
      path: toCatalogUrl(childFolder, baseUrl),
    })
  }

  return items
}
