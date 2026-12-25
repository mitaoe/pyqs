"use client"

import Link from "next/link"
import { House } from "@phosphor-icons/react"
import { motion } from "motion/react"
import Layout from "@/components/layout/Layout"
import LottieAnimation from "@/components/animations/LottieAnimation"
import { buttonLook } from "@/components/button"
import FadeIn from "@/components/animations/FadeIn"

export default function NotFound() {
  const buttonClasses =
    "flex h-14 w-[180px] items-center justify-center overflow-hidden rounded-full px-4 text-sm font-medium shadow-lg transition-colors"

  return (
    <Layout>
      <div className="flex min-h-[76vh] flex-col items-center justify-center px-4 text-center">
        <FadeIn from="top" duration={0.8}>
          <div className="relative mb-6">
            <div className="h-80 w-80 sm:h-96 sm:w-96">
              <LottieAnimation
                animationName="cursor"
                loop={true}
                autoplay={true}
                className="h-full w-full"
              />
            </div>
          </div>
        </FadeIn>

        <FadeIn from="bottom" delay={0.3} duration={0.5}>
          <h2 className="mb-4 text-2xl font-medium tracking-tight text-content sm:text-3xl">
            This ghost took a wrong turn
          </h2>
        </FadeIn>

        <FadeIn delay={0.4} duration={0.4}>
          <motion.div
            whileHover={{ scale: 1.03 }}
            whileTap={{ scale: 0.98 }}
            transition={{
              type: "spring",
              stiffness: 400,
              damping: 17,
            }}
          >
            <Link href="/" className={`${buttonClasses} ${buttonLook.filled}`}>
              <House weight="bold" className="mr-2" size={20} />
              <span>Go Home</span>
            </Link>
          </motion.div>
        </FadeIn>
      </div>
    </Layout>
  )
}
