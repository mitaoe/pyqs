import { describe, expect, it } from "vitest"
import worker from "../../worker/src/worker.js"

const env = {
  PDF_BUCKET: {
    get: async (key: string) =>
      key === "paper.pdf" ? { body: "%PDF", httpEtag: '"etag"', writeHttpMetadata() {} } : null,
  },
}

const responses = [
  ["a paper", "GET", "/paper.pdf", 200],
  ["a missing paper", "GET", "/missing.pdf", 404],
  ["a malformed path", "GET", "/%", 400],
  ["the root", "GET", "/", 200],
  ["a preflight", "OPTIONS", "/paper.pdf", 204],
] as const

const origins = [
  ["https://mitaoe-pyqs.vercel.app", "https://mitaoe-pyqs.vercel.app"],
  ["https://mozilla.github.io", "https://mozilla.github.io"],
  ["https://example.com", ""],
  [undefined, ""],
] as const

describe("storage worker CORS", () => {
  it.each(responses)("varies by origin for %s", async (_, method, path, status) => {
    for (const [origin, allowed] of origins) {
      const headers: HeadersInit = origin ? { Origin: origin } : {}
      const request = new Request(`https://storage.test${path}`, { method, headers })
      const response = await worker.fetch(request, env)

      expect(response.status).toBe(status)
      expect(response.headers.get("Vary")).toBe("Origin")
      expect(response.headers.get("Access-Control-Allow-Origin")).toBe(allowed)
    }
  })
})
