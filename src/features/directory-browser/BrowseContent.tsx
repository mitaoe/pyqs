"use client"

import { useEffect } from "react"
import { useSearchParams, useRouter } from "next/navigation"
import { toast } from "sonner"
import DirectoryBrowser from "./DirectoryBrowser"
import { useDirectoryStructure } from "./useDirectoryStructure"
import type { DirectoryNode, Paper } from "@/types/paper"

interface PaperWithSubject extends Paper {
  subject: string
}

function getCurrentNode(structure: DirectoryNode, path: string): DirectoryNode | null {
  if (!path) return structure

  const parts = path.split("/").filter(Boolean)
  let currentNode = structure

  for (const part of parts) {
    const child = Object.values(currentNode.children).find(
      (node) => node.type === "directory" && node.name === part,
    )
    if (!child) {
      return null
    }
    currentNode = child
  }

  return currentNode
}

function browseUrl(path: string): string {
  return `/browse?path=${path.split("/").map(encodeURIComponent).join("/")}`
}

export default function BrowseContent() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const currentPath = searchParams.get("path") || ""

  const { structure, isLoading, error, fetchDirectoryData } = useDirectoryStructure()
  const currentNode = structure ? getCurrentNode(structure, currentPath) : null

  useEffect(() => {
    if (!structure && !isLoading && !error) {
      fetchDirectoryData()
    }
  }, [structure, isLoading, error, fetchDirectoryData])

  useEffect(() => {
    if (structure && !currentNode && currentPath) {
      toast.error("Directory not found")
    }
  }, [structure, currentNode, currentPath])

  const handleNavigate = (path: string) => {
    if (path === "../") {
      const parts = currentPath.split("/").filter(Boolean)
      const parentName = parts[parts.length - 2] || "root"
      parts.pop()
      const newPath = parts.join("/")
      router.push(newPath ? browseUrl(newPath) : "/browse")
      toast.info(`Navigated back to ${parentName}`)
    } else {
      router.push(browseUrl(path))
    }
  }

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="text-content/70">Loading directory structure...</div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="rounded-lg border border-red-500/20 bg-red-500/10 p-4 text-red-700 dark:text-red-500">
        {error.message}
      </div>
    )
  }

  if (!currentNode) {
    return (
      <div className="rounded-lg border border-accent bg-secondary p-8 text-center text-content/70">
        Directory not found
      </div>
    )
  }

  const items = Object.entries(currentNode.children).map(([name, node]) => ({
    name,
    isDirectory: node.type === "directory",
    path: node.path,
    metadata: node.metadata && {
      ...node.metadata,
      year: node.metadata.year || "Unknown",
      branch: node.metadata.branch || "Unknown",
      semester: node.metadata.semester || "Unknown",
      examType: node.metadata.examType || "Unknown",
      subject: (node.metadata as PaperWithSubject).subject || "Unknown",
    },
  }))

  return (
    <div className="space-y-6">
      <DirectoryBrowser
        items={items}
        currentPath={currentPath}
        onNavigate={handleNavigate}
        meta={currentNode.meta}
      />
    </div>
  )
}
