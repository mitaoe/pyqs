import { cpSync, rmSync } from "node:fs"
import type { NextConfig } from "next"
import pdfjs from "pdfjs-dist/package.json"

const SAFE = "[^%?#/]"
const SAFE_NOT_DOT = "[^%?#/.]"
const SINGLE_PATH_SEGMENT = `(?<subject>(?:${SAFE_NOT_DOT}${SAFE}*|\\.${SAFE_NOT_DOT}${SAFE}*|\\.\\.${SAFE}+))`

const PDFJS_PUBLIC_DIR = "public/pdfjs"

if (!process.env.PDFJS_VIEWER_ASSEMBLED) {
  rmSync(PDFJS_PUBLIC_DIR, { recursive: true, force: true })
  for (const [from, to] of [
    ["vendor/pdfjs-viewer", ""],
    ["node_modules/pdfjs-dist/legacy/build/pdf.min.mjs", "build/pdf.mjs"],
    ["node_modules/pdfjs-dist/legacy/build/pdf.worker.min.mjs", "build/pdf.worker.mjs"],
    ["node_modules/pdfjs-dist/legacy/web/images", "web/images"],
    ["node_modules/pdfjs-dist/cmaps", "web/cmaps"],
    ["node_modules/pdfjs-dist/standard_fonts", "web/standard_fonts"],
    ["node_modules/pdfjs-dist/wasm", "web/wasm"],
    ["node_modules/pdfjs-dist/iccs", "web/iccs"],
  ]) {
    cpSync(from, `${PDFJS_PUBLIC_DIR}/${pdfjs.version}/${to}`, { recursive: true })
  }
  process.env.PDFJS_VIEWER_ASSEMBLED = "1"
}

const nextConfig: NextConfig = {
  reactStrictMode: true,
  env: {
    NEXT_PUBLIC_PDFJS_VERSION: pdfjs.version,
  },
  logging: {
    fetches: {
      fullUrl: true,
    },
  },
  async headers() {
    return [
      {
        source: "/pdfjs/:path*",
        headers: [{ key: "Cache-Control", value: "public, max-age=31536000, immutable" }],
      },
    ]
  },
  async rewrites() {
    return {
      beforeFiles: [
        {
          source: "/papers",
          has: [{ type: "query", key: "subject", value: SINGLE_PATH_SEGMENT }],
          destination: "/papers/:subject",
        },
      ],
      afterFiles: [],
      fallback: [],
    }
  },
}

export default nextConfig
