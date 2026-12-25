"use client"

import { FileText } from "@phosphor-icons/react"
import FadeIn from "@/components/animations/FadeIn"
import PaperChips from "@/components/PaperChips"
import type { ViewMode } from "../hooks/useViewMode"
import { selectableCardProps, type PaperCollectionProps } from "./paper-collection"
import { PaperActions, PaperTitle, SelectionBox } from "./PaperParts"

export default function PaperCards({ view, ...props }: PaperCollectionProps & { view: ViewMode }) {
  const { papers, isSelectMode, isSelected } = props
  const isList = view === "list"
  return (
    <div
      data-papers-list=""
      data-view={view}
      className="row:space-y-3 row:sm:space-y-4 card:grid card:grid-cols-1 card:sm:grid-cols-2 card:lg:grid-cols-3 card:xl:grid-cols-4 card:gap-6 card:sm:gap-8"
    >
      {papers.map((paper, index) => (
        <FadeIn
          key={`${paper.fileName}-${index}`}
          delay={Math.min(index * (isList ? 0.03 : 0.05), isList ? 0.2 : 0.3)}
          duration={isList ? 0.4 : 0.5}
        >
          <div
            data-paper-file={paper.fileName}
            className={`flex cursor-pointer justify-between bg-secondary border-2 rounded-xl transition-all duration-300 row:items-center row:sm:gap-4 row:p-3 row:sm:p-4 row:hover:shadow-md card:h-full card:flex-col card:p-4 card:sm:p-5 card:hover:shadow-lg ${
              isSelected(paper.url)
                ? "border-brand shadow-brand/20 row:shadow-xs/100 card:shadow-md/100 hover:shadow-initial"
                : "border-accent/30 hover:border-accent/50"
            } ${
              isSelectMode
                ? "focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2 focus-visible:ring-offset-primary"
                : ""
            }`}
            {...selectableCardProps(paper, props)}
            onContextMenu={(e) => e.preventDefault()}
          >
            <div className="row:flex row:min-w-0 row:max-w-[70%] row:items-center row:gap-3 row:sm:gap-4 card:mb-4">
              {isList &&
                (isSelectMode ? (
                  <SelectionBox selected={isSelected(paper.url)} className="shrink-0" />
                ) : (
                  <div className="hidden lg:flex h-10 w-10 items-center justify-center rounded-lg bg-primary/60 shrink-0">
                    <FileText size={20} weight="duotone" className="text-content/80" />
                  </div>
                ))}
              <div className="row:flex row:min-w-0 row:flex-col row:overflow-hidden">
                <div className="flex row:mb-1 card:mb-3 card:items-start card:justify-between">
                  <div className="flex flex-wrap gap-2 card:items-start">
                    <PaperChips
                      year={paper.year}
                      examType={paper.examType}
                      label={paper.label}
                      className="px-2 row:py-0.5 card:py-1"
                    />
                  </div>
                  {!isList && isSelectMode && <SelectionBox selected={isSelected(paper.url)} />}
                </div>
                <PaperTitle
                  paper={paper}
                  className="row:sm:max-lg:line-clamp-2 row:sm:max-lg:wrap-anywhere row:lg:truncate card:mb-2 card:sm:line-clamp-2 card:leading-tight card:sm:leading-6"
                  noteClassName="row:mt-0.5"
                />
              </div>
            </div>
            {!isSelectMode && <PaperActions paper={paper} collection={props} />}
          </div>
        </FadeIn>
      ))}
    </div>
  )
}
