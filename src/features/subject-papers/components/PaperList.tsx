"use client"

import { CheckSquare, Download, Eye, FileText, Square } from "@phosphor-icons/react"
import FadeIn from "@/components/animations/FadeIn"
import { selectableCardProps, type PaperCollectionProps } from "./paper-collection"

export default function PaperList(props: PaperCollectionProps) {
  const {
    papers,
    labelsByUrl,
    rowsByUrl,
    isSelectMode,
    isSelected,
    onToggleSelected,
    onPreview,
    onDownload,
    isDownloading,
    isServerDown,
  } = props
  return (
    <div data-papers-list="" className="space-y-3 sm:space-y-4">
      {papers.map((paper, index) => (
        <FadeIn
          key={`${paper.fileName}-${index}`}
          delay={Math.min(index * 0.03, 0.2)}
          duration={0.4}
        >
          <div
            data-paper-file={paper.fileName}
            className={`flex items-center justify-between bg-secondary border-2 rounded-xl p-3 sm:p-4 transition-all duration-300 hover:shadow-md ${
              isSelected(paper.url)
                ? "border-brand shadow-xs/100 shadow-brand/20 hover:shadow-initial"
                : "border-accent/30 hover:border-accent/50"
            } ${
              isSelectMode
                ? "cursor-pointer focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2 focus-visible:ring-offset-primary"
                : ""
            }`}
            {...selectableCardProps(paper, props)}
            onContextMenu={(e) => e.preventDefault()}
          >
            <div className="flex items-center gap-3 sm:gap-4 max-w-[70%]">
              {isSelectMode ? (
                <div
                  className={`w-5 h-5 shrink-0 rounded-sm flex items-center justify-center transition-colors duration-200 ${
                    isSelected(paper.url)
                      ? "bg-blue-600 text-white"
                      : "bg-primary/40 text-content/80"
                  }`}
                  onClick={(e) => {
                    e.stopPropagation()
                    onToggleSelected(paper.url)
                  }}
                >
                  {isSelected(paper.url) ? (
                    <CheckSquare size={14} weight="fill" />
                  ) : (
                    <Square size={14} weight="regular" />
                  )}
                </div>
              ) : (
                <div className="hidden sm:flex h-10 w-10 items-center justify-center rounded-lg bg-primary/60 shrink-0">
                  <FileText size={20} weight="duotone" className="text-content/80" />
                </div>
              )}
              <div className="flex flex-col overflow-hidden min-w-0">
                <div className="flex flex-wrap gap-2 mb-1">
                  <span className="px-2 py-0.5 bg-accent/20 rounded-md text-xs font-medium whitespace-nowrap">
                    {paper.year}
                  </span>
                  <span
                    className={`px-2 py-0.5 bg-primary/60 rounded-md text-xs font-medium whitespace-nowrap ${
                      paper.examType === "Unknown" ? "max-sm:hidden" : ""
                    }`}
                  >
                    {paper.examType}
                  </span>
                  {labelsByUrl.has(paper.url) && (
                    <span className="px-2 py-0.5 bg-accent/20 rounded-md text-xs font-medium wrap-anywhere">
                      {labelsByUrl.get(paper.url)}
                    </span>
                  )}
                </div>
                <h3 className="text-sm sm:text-base font-medium text-content max-sm:wrap-anywhere sm:truncate">
                  <span className="sm:hidden">{rowsByUrl.get(paper.url)?.summary}</span>
                  <span className="max-sm:hidden">{paper.fileName}</span>
                </h3>
                {rowsByUrl.get(paper.url)?.fileName && (
                  <p className="sm:hidden mt-0.5 text-xs text-content/70 wrap-anywhere">
                    {rowsByUrl.get(paper.url)?.fileName}
                  </p>
                )}
              </div>
            </div>
            {!isSelectMode ? (
              <div className="flex gap-2 shrink-0">
                <button
                  onClick={(e) => {
                    e.stopPropagation()
                    onPreview(paper)
                  }}
                  disabled={isServerDown}
                  aria-label="Preview"
                  className="flex items-center gap-2 bg-accent/20 text-content rounded-lg px-3 py-2 text-sm font-medium transition-colors duration-200 hover:bg-accent/30 focus:outline-hidden focus:ring-2 focus:ring-accent/50 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <Eye size={16} weight="duotone" />
                  <span className="hidden sm:inline">Preview</span>
                </button>
                <button
                  onClick={(e) => {
                    e.stopPropagation()
                    onDownload(paper)
                  }}
                  disabled={isDownloading(paper) || isServerDown}
                  aria-label="Download"
                  className="flex items-center gap-2 bg-blue-600 text-white rounded-lg px-3 py-2 text-sm font-medium transition-colors duration-200 hover:bg-blue-700 focus:outline-hidden focus:ring-2 focus:ring-brand/50 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <Download
                    size={16}
                    weight="duotone"
                    className={isDownloading(paper) ? "animate-spin" : ""}
                  />
                  <span className="hidden sm:inline">Download</span>
                </button>
              </div>
            ) : null}
          </div>
        </FadeIn>
      ))}
    </div>
  )
}
