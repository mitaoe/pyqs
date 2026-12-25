export interface Paper {
  year: string
  examType: string
  branch: string
  semester: string
  subject: string
  standardSubject: string
  fileName: string
  url: string
  isDirectory?: boolean
}

export interface Stats {
  totalFiles: number
  totalDirectories: number
  lastUpdated: Date
}

export interface Meta {
  years: string[]
  branches: string[]
  examTypes: string[]
  semesters: string[]
  subjects: string[]
  standardSubjects: string[]
}

// Directory structure types
export interface DirectoryStats {
  totalFiles: number
  totalDirectories: number
}

export interface DirectoryMeta {
  papers: Paper[]
  years: string[]
  branches: string[]
  examTypes: string[]
  semesters: string[]
  subjects: string[]
  standardSubjects: string[]
}

export interface DirectoryNode {
  name: string
  path: string
  type: "file" | "directory"
  parent?: DirectoryNode
  children: Record<string, DirectoryNode>
  stats: DirectoryStats
  metadata?: Paper
  meta: DirectoryMeta
}

export type DirectoryStructure = DirectoryNode

export interface DirectoryDocument {
  _id: string
  structure: DirectoryStructure
  stats: DirectoryStats
  meta: DirectoryMeta
  lastUpdated: Date
}
