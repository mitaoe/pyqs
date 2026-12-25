import { afterAll, describe, expect, it, vi } from "vitest"
import type { DirectoryNode } from "@/types/paper"

vi.mock("@/lib/mongodb", () => ({
  connectToMongo: () => Promise.reject(new Error("secret internal detail")),
}))

vi.mock("next/server", async (importOriginal) => ({
  ...(await importOriginal<typeof import("next/server")>()),
  connection: vi.fn(),
}))

vi.stubEnv("NEXT_PUBLIC_PDF_BASE_URL", "https://pdfs.example")
vi.stubEnv("MONGODB_URI", "mongodb://unused")

const { rewriteDirectoryUrls } = await import("@/features/catalog/pdf-url")
const { GET } = await import("@/app/api/directory/route")
const { connection } = await import("next/server")

afterAll(() => vi.unstubAllEnvs())

const meta = { years: [], branches: [], examTypes: [], semesters: [] }

describe("directory structure", () => {
  it("rewrites PDF links in a tree as the crawler stores it", () => {
    const stored = {
      meta,
      path: "http://43.227.20.36:82/papers/",
      children: {
        Empty: { meta, path: "Empty" },
        a_pdf: {
          meta,
          path: "a.pdf",
          metadata: { url: "http://43.227.20.36:82/papers/a.pdf" },
        },
      },
    } as unknown as DirectoryNode

    const tree = rewriteDirectoryUrls(stored)

    expect(tree.path).toBe("https://pdfs.example/papers/")
    expect(tree.children.a_pdf.metadata?.url).toBe("https://pdfs.example/papers/a.pdf")
    expect(tree.children.Empty.children).toEqual({})
  })

  it("keeps an error out of the cache and its internal text from the client", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {})

    const response = await GET()

    expect(response.status).toBe(500)
    expect(await response.json()).toEqual({ error: "Failed to fetch directory structure" })
    expect(connection).toHaveBeenCalled()
  })
})
