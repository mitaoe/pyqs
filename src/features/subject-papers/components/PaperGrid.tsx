"use client"

import FadeIn from "@/components/animations/FadeIn"
import PaperChips from "@/components/PaperChips"
import { selectableCardProps, type PaperCollectionProps } from "./paper-collection"
import { PaperActions, PaperTitle, SelectionBox } from "./PaperParts"

export default function PaperGrid(props: PaperCollectionProps) {
  const { papers, isSelectMode, isSelected } = props
  return (
    <div
      data-papers-list=""
      className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6 sm:gap-8"
    >
      {papers.map((paper, index) => (
        <FadeIn
          key={`${paper.fileName}-${index}`}
          delay={Math.min(index * 0.05, 0.3)}
          duration={0.5}
        >
          <div
            data-paper-file={paper.fileName}
            className={`cursor-pointer bg-secondary border-2 rounded-xl p-4 sm:p-5 flex flex-col justify-between transition-all duration-300 hover:shadow-lg h-full ${
              isSelected(paper.url)
                ? "border-brand shadow-md/100 shadow-brand/20 hover:shadow-initial"
                : "border-accent/30 hover:border-accent/50"
            } ${
              isSelectMode
                ? "focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2 focus-visible:ring-offset-primary"
                : ""
            }`}
            {...selectableCardProps(paper, props)}
            onContextMenu={(e) => e.preventDefault()}
          >
            <div className="mb-4">
              <div className="flex items-start justify-between mb-3">
                <div className="flex items-start gap-2 flex-wrap">
                  <PaperChips
                    year={paper.year}
                    examType={paper.examType}
                    label={paper.label}
                    className="px-2 py-1"
                  />
                </div>
                {isSelectMode && <SelectionBox selected={isSelected(paper.url)} />}
              </div>
              <PaperTitle
                paper={paper}
                className="mb-2 sm:line-clamp-2 leading-tight sm:leading-6"
              />
            </div>
            {!isSelectMode && <PaperActions paper={paper} collection={props} layout="card" />}
          </div>
        </FadeIn>
      ))}
    </div>
  )
}
