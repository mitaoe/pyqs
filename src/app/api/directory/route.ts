import { readFile } from "node:fs/promises"
import { connection, NextResponse } from "next/server"
import Directory from "@/models/Directory"
import { connectToMongo } from "@/lib/mongodb"
import { rewriteDirectoryUrls } from "@/features/catalog/pdf-url"
import type { DirectoryDocument } from "@/types/paper"

export const revalidate = 86400

async function uncachedError(error: string, status: number) {
  await connection()
  return NextResponse.json({ error }, { status })
}

async function readFromMongo(uri: string) {
  await connectToMongo(uri)

  return (await Directory.findOne().sort({ lastUpdated: -1 }).lean()) as DirectoryDocument | null
}

export async function GET() {
  const file = process.env.DIRECTORY_FILE
  const uri = process.env.MONGODB_URI
  if (!file && !uri) {
    return uncachedError("MONGODB_URI is not set", 503)
  }

  try {
    const doc: DirectoryDocument | null = file
      ? JSON.parse(await readFile(file, "utf8"))
      : await readFromMongo(uri!)

    if (!doc) {
      console.warn("No directory structure found in database")
      return uncachedError("No directory structure found", 404)
    }

    const structure = doc.structure
    if (!structure || !structure.children || typeof structure.children !== "object") {
      console.error("Invalid directory structure:", structure)
      return uncachedError("Invalid directory structure", 500)
    }

    const rewrittenStructure = rewriteDirectoryUrls(structure)

    return NextResponse.json({
      structure: rewrittenStructure,
      meta: rewrittenStructure.meta,
      stats: doc.stats,
      lastUpdated: doc.lastUpdated,
    })
  } catch (error) {
    console.error("Failed to fetch directory structure:", error)

    if (error instanceof Error && (error.name === "MongooseError" || error.name === "MongoError")) {
      return uncachedError("Database connection error", 503)
    }

    return uncachedError("Failed to fetch directory structure", 500)
  }
}
