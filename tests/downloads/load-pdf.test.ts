import { expect, test, vi } from "vitest"
import { loadPdf } from "@/features/downloads/load-pdf"

const stored: string[] = []

vi.mock("@/features/downloads/pdf-cache/manager", () => ({
  getCacheManager: () => ({
    getPdf: async () => null,
    storePdf: async (url: string) => {
      await new Promise((resolve) => setTimeout(resolve))
      stored.push(url)
    },
  }),
}))

test("a caller that knows the paper saves a load started without it", async () => {
  const fetch = vi.fn(async () => new Response("%PDF-1.4"))
  vi.stubGlobal("fetch", fetch)
  const url = "https://storage.example/paper.pdf"
  const paper = {
    url,
    fileName: "paper.pdf",
    subject: "Computer Networks",
    standardSubject: "Computer Networks",
    year: "2024",
  }

  const download = loadPdf(url, paper.fileName)
  const preview = loadPdf(url, paper.fileName, paper)
  await download
  await (
    await preview
  ).saved

  expect(stored).toEqual([url])
  expect(fetch).toHaveBeenCalledTimes(1)
})
