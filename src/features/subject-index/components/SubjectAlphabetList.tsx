"use client"

import { useState, useMemo } from "react"
import Link from "next/link"
import { motion } from "motion/react"
import {
  ALPHABET,
  groupSubjectsByLetter,
  getAvailableLetters,
  publicSubjectHref,
} from "@/features/catalog/subjects"
import { useIsHydrated } from "@/hooks/useIsHydrated"
import { useSubjectNavigation } from "../useSubjectNavigation"

const sectionId = (letter: string) => `subjects-${letter}`

interface SubjectsProps {
  subjects: string[]
}

export function AlphabetBar({ subjects }: SubjectsProps) {
  const [activeSection, setActiveSection] = useState<string | null>(null)
  const [hoverLetter, setHoverLetter] = useState<string | null>(null)

  const availableLetters = useMemo(() => getAvailableLetters(subjects), [subjects])

  const scrollToSection = (letter: string) => {
    const section = document.getElementById(sectionId(letter))
    if (section) {
      section.scrollIntoView({ behavior: "smooth" })
      setActiveSection(letter)
    }
  }

  return (
    <div className="w-full mx-auto">
      <div className="flex flex-wrap justify-center gap-2 sm:gap-3">
        {ALPHABET.map((letter) => (
          <button
            key={letter}
            onClick={() => availableLetters.has(letter) && scrollToSection(letter)}
            onMouseEnter={() => setHoverLetter(letter)}
            onMouseLeave={() => setHoverLetter(null)}
            className={`
              flex items-center justify-center rounded-lg font-medium transition-all duration-300 ease-out
              h-10 w-10 text-base
              sm:h-11 sm:w-11 sm:text-lg
              md:h-11 md:w-11 md:text-lg
              lg:h-11 lg:w-11 lg:text-lg
              ${
                availableLetters.has(letter)
                  ? activeSection === letter
                    ? "bg-fill text-white shadow-md ring-2 ring-brand/50"
                    : hoverLetter === letter
                      ? "bg-brand/10 text-brand-text border border-brand/20 shadow-xs"
                      : "bg-secondary text-content/80 hover:bg-brand/10 hover:text-brand-text"
                  : "cursor-default opacity-40 bg-secondary/80"
              }
            `}
            disabled={!availableLetters.has(letter)}
            aria-label={`Jump to subjects starting with letter ${letter}`}
          >
            {letter}
          </button>
        ))}
      </div>
    </div>
  )
}

export default function SubjectAlphabetList({ subjects }: SubjectsProps) {
  const { openSubject, prefetchHandlers } = useSubjectNavigation()
  const isHydrated = useIsHydrated()

  const subjectsByLetter = useMemo(() => groupSubjectsByLetter(subjects), [subjects])

  return (
    <div className="w-full mx-auto">
      <div className="space-y-16">
        {ALPHABET.map((letter) => {
          if (!subjectsByLetter[letter]?.length) return null

          return (
            <motion.div
              key={letter}
              id={sectionId(letter)}
              className="scroll-mt-32"
              initial={isHydrated ? { opacity: 0 } : false}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.3 }}
            >
              <div className="flex items-center mb-6">
                <h2 className="flex h-12 w-12 items-center justify-center rounded-lg bg-fill text-xl sm:text-2xl font-bold text-white shadow-md">
                  {letter}
                </h2>
                <div className="h-px flex-1 bg-accent/50 ml-4"></div>
              </div>

              <div className="grid gap-x-6 gap-y-4 grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                {subjectsByLetter[letter].map((subject, index) => (
                  <motion.div
                    key={subject}
                    initial={isHydrated ? { opacity: 0, y: 10 } : false}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{
                      duration: 0.3,
                      delay: index * 0.03,
                    }}
                    className="group"
                  >
                    <div className="inline-block relative w-full">
                      <Link
                        href={publicSubjectHref(subject)}
                        prefetch={false}
                        onNavigate={(event) => {
                          event.preventDefault()
                          openSubject(subject)
                        }}
                        {...prefetchHandlers(subject)}
                        className="inline-block text-left py-2.5 px-2.5 text-content transition-colors duration-200 w-full text-base sm:text-lg font-medium group-hover:text-brand-text"
                      >
                        {subject}
                      </Link>
                      <div className="absolute bottom-0 left-0 w-full h-[1.5px] overflow-hidden">
                        <div className="w-full h-full bg-brand transform translate-x-[-101%] group-hover:translate-x-0 transition-transform duration-300 ease-out" />
                      </div>
                    </div>
                  </motion.div>
                ))}
              </div>
            </motion.div>
          )
        })}
      </div>
    </div>
  )
}
