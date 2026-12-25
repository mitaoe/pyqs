"use client"

import { motion } from "motion/react"
import { ReactNode } from "react"
import { useIsHydrated } from "@/hooks/useIsHydrated"

interface PageTransitionProps {
  children: ReactNode
}

export default function PageTransition({ children }: PageTransitionProps) {
  const isHydrated = useIsHydrated()

  return (
    <motion.div
      initial={isHydrated ? { opacity: 0, y: 20 } : false}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -20 }}
      transition={{
        type: "spring",
        stiffness: 260,
        damping: 20,
        duration: 0.3,
      }}
    >
      {children}
    </motion.div>
  )
}
