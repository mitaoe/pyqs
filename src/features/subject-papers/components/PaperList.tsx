"use client"

import { FileText } from "@phosphor-icons/react"
import FadeIn from "@/components/animations/FadeIn"
import PaperChips from "@/components/PaperChips"
import { selectableCardProps, type PaperCollectionProps } from "./paper-collection"
import { PaperActions, PaperTitle, SelectionBox } from "./PaperParts"

export default function PaperList(props: PaperCollectionProps) {
  const { papers, isSelectMode, isSelected } = props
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
            className={`flex items-center justify-between sm:gap-4 bg-secondary border-2 rounded-xl p-3 sm:p-4 transition-all duration-300 hover:shadow-md ${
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
            <div className="flex items-center gap-3 sm:gap-4 max-w-[70%] min-w-0">
              {isSelectMode ? (
                <SelectionBox selected={isSelected(paper.url)} className="shrink-0" />
              ) : (
                <div className="hidden lg:flex h-10 w-10 items-center justify-center rounded-lg bg-primary/60 shrink-0">
                  <FileText size={20} weight="duotone" className="text-content/80" />
                </div>
              )}
              <div className="flex flex-col overflow-hidden min-w-0">
                <div className="flex flex-wrap gap-2 mb-1">
                  <PaperChips
                    year={paper.year}
                    examType={paper.examType}
                    label={paper.label}
                    className="px-2 py-0.5"
                  />
                </div>
                <PaperTitle
                  paper={paper}
                  className="sm:max-lg:line-clamp-2 sm:max-lg:wrap-anywhere lg:truncate"
                  noteClassName="mt-0.5"
                />
              </div>
            </div>
            {!isSelectMode && <PaperActions paper={paper} collection={props} layout="row" />}
          </div>
        </FadeIn>
      ))}
    </div>
  )
}
