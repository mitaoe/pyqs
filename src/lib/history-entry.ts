export const readEntry = <T>(key: string): T | undefined => window.history.state?.[key]

export function writeEntry(
  values: Record<string, unknown>,
  method: "pushState" | "replaceState" = "replaceState",
): void {
  window.history[method]({ ...window.history.state, ...values }, "")
}

export function replaceUrl(url: string): void {
  const state = window.history.state
  const ownState = Object.entries(state ?? {}).filter(([key]) => !key.startsWith("__"))
  window.history.replaceState(Object.fromEntries(ownState), "", url)
  if (!window.history.state?.__NA) window.history.replaceState(state, "", url)
}

export const travel = (delta: number): void => window.history.go(delta)

export function ensureEntryId(name: string): string {
  const existing = readEntry<string>(name)
  if (existing) return existing

  const id = `${Date.now()}-${Math.random()}`
  writeEntry({ [name]: id })
  return id
}

export function readEntryValue<T>(name: string): T | undefined {
  if (typeof window === "undefined") return
  const id = readEntry<string>(name)
  if (!id) return
  try {
    const value = sessionStorage.getItem(`${name}:${id}`)
    return value === null ? undefined : JSON.parse(value)
  } catch (error) {
    console.warn(`Failed to read "${name}" from sessionStorage:`, error)
  }
}

export function writeEntryValue(name: string, id: string, value: unknown): void {
  try {
    sessionStorage.setItem(`${name}:${id}`, JSON.stringify(value))
  } catch (error) {
    console.warn(`Failed to save "${name}" to sessionStorage:`, error)
  }
}

function markRestoring(): void {
  const saved = (name: string) =>
    JSON.parse(sessionStorage.getItem(`${name}:${window.history.state?.[name]}`) ?? "null")
  const filters = saved("paperVisit")
  const isRestoring =
    saved("listVisit") > 0 ||
    saved("paperPlace") > 0 ||
    saved("paperView") !== null ||
    filters?.years.length > 0 ||
    filters?.examTypes.length > 0 ||
    window.history.state?.overlayEntry?.overlays.includes("selection")
  if (isRestoring) document.documentElement.setAttribute("data-restoring", "")
}

export const MARK_RESTORING_SCRIPT = `try{(${markRestoring})()}catch{}`

export const showRestored = (): void => document.documentElement.removeAttribute("data-restoring")
