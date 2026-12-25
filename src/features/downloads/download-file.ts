import { toast } from "sonner"
import { loadPdf } from "./load-pdf"
import { saveBlob } from "./save-blob"
import type { DownloadablePaper } from "./types"

export async function downloadFile(
  url: string,
  fileName: string,
  paper?: DownloadablePaper,
): Promise<boolean> {
  try {
    const { blob, serverFileName, saved } = await loadPdf(url, fileName, paper)
    await saved
    saveBlob(blob, serverFileName ?? fileName)
    return true
  } catch (error) {
    console.error("Download failed:", error)
    toast.error("Failed to download file. Please try again.")
    return false
  }
}
