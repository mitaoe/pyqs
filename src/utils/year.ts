const DEFAULT_MIN_YEAR = "2016"

/**
 * Returns the maximum academic year accepted during catalog ingestion,
 * allowing one year ahead of the current calendar year for upcoming batches.
 */
export function getMaxCatalogYear(referenceDate: Date = new Date()): string {
  return String(referenceDate.getFullYear() + 1)
}

function safeDecode(value: string): string {
  try {
    return decodeURIComponent(value)
  } catch {
    return value
  }
}

/**
 * Extracts a 4-digit academic year from a directory path or filename.
 * Supports spaced directory segments (e.g. `2 0 2 6` or `2%200%202%206`) and
 * contiguous 4-digit years within `[minYear, maxYear]`.
 */
export function parseCatalogYear(
  filePath: string,
  fileName: string,
  minYear: string = DEFAULT_MIN_YEAR,
  maxYear: string = getMaxCatalogYear(),
): string | null {
  const decodedPath = safeDecode(filePath)
  const pathYearMatch = decodedPath.match(/(?:^|\/)(2\s*0\s*\d\s*\d)(?=\D|$)/)
  if (pathYearMatch) {
    const year = pathYearMatch[1].replace(/\s+/g, "")
    if (year >= minYear && year <= maxYear) {
      return year
    }
  }

  const fileYearMatch = fileName.match(/20\d{2}/)
  if (fileYearMatch) {
    const year = fileYearMatch[0]
    if (year >= minYear && year <= maxYear) {
      return year
    }
  }

  return null
}
