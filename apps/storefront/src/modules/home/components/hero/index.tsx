"use client"

import {
  AnimatePresence,
  motion,
  useMotionValueEvent,
  useReducedMotion,
  useScroll,
} from "motion/react"
import dynamic from "next/dynamic"
import { useEffect, useRef, useState } from "react"

import { Button } from "@/components/ui/button"
import LocalizedClientLink from "@modules/common/components/localized-client-link"
import {
  BED_SIZES,
  bedFootprint,
  finishFor,
} from "@modules/products/components/bed-configurator/bed-spec"

// The hero tells the configurator's story as you scroll: the bed changes
// finish, then grows through the sizes, then lifts its storage. Three.js only
// loads in the browser; until then the warm backdrop stands on its own.
const HeroScene = dynamic(() => import("./hero-scene"), { ssr: false })

const FINISHES = ["silver-ottoman", "grey-ottoman", "navy-ottoman"]
const SIZES = ["Double", "King", "Super King"]

const CHAPTERS = [
  {
    eyebrow: "01 — Finish",
    title: "Choose your upholstery",
    body: "Silver, charcoal or navy woven fabric, wrapped over a solid frame.",
  },
  {
    eyebrow: "02 — Size",
    title: "Choose your size",
    body: "From a double to a super king, sized to standard UK mattresses.",
  },
  {
    eyebrow: "03 — Storage",
    title: "Lift the lid",
    body: "Gas struts raise the whole platform on a full storage well beneath.",
  },
]

/** Splits scroll progress into a chapter and a step within it. */
const stepAt = (p: number) => {
  const chapter = Math.min(2, Math.floor(p * 3))
  const within = Math.min(0.999, Math.max(0, p * 3 - chapter))
  return { chapter, step: Math.floor(within * 3) }
}

export default function Hero() {
  // Read after mount so the server and first client render agree.
  const prefersReduced = useReducedMotion()
  const [mounted, setMounted] = useState(false)
  useEffect(() => setMounted(true), [])
  const reducedMotion = mounted && !!prefersReduced
  const [{ chapter, step }, setStage] = useState({ chapter: 0, step: 0 })
  useEffect(() => {
    if (reducedMotion) setStage({ chapter: 0, step: 0 })
  }, [reducedMotion])
  const track = useRef<HTMLElement>(null)
  const { scrollYProgress } = useScroll({
    target: track,
    offset: ["start start", "end end"],
  })

  const [visible, setVisible] = useState(true)
  const [webgl, setWebgl] = useState(false)
  const [compact, setCompact] = useState(false)

  useMotionValueEvent(scrollYProgress, "change", (p) => {
    // Without the scroll story, chapters change only from the rail below.
    if (reducedMotion) return
    const next = stepAt(p)
    setStage((prev) =>
      prev.chapter === next.chapter && prev.step === next.step ? prev : next,
    )
  })

  useEffect(() => {
    try {
      const c = document.createElement("canvas")
      setWebgl(!!(c.getContext("webgl2") || c.getContext("webgl")))
    } catch {
      setWebgl(false)
    }
    const query = window.matchMedia("(max-width: 1023px)")
    setCompact(query.matches)
    const onChange = () => setCompact(query.matches)
    query.addEventListener("change", onChange)

    const el = track.current
    const observer = new IntersectionObserver(([e]) =>
      setVisible(e.isIntersecting),
    )
    if (el) observer.observe(el)
    return () => {
      query.removeEventListener("change", onChange)
      observer.disconnect()
    }
  }, [])

  // Chapter 1 cycles the finishes; later chapters hold the last one.
  const finishHandle = FINISHES[chapter === 0 ? step : 2]
  const finish = finishFor(finishHandle)
  const size =
    chapter === 0 ? "Double" : chapter === 1 ? SIZES[step] : "Super King"
  const footprint = bedFootprint(size, "ottoman")

  /** Jumps the page to the point in the story where a chapter begins. */
  const goTo = (index: number) => {
    if (reducedMotion) {
      setStage({ chapter: index, step: index === 1 ? 2 : 0 })
      return
    }
    const el = track.current
    if (!el) return
    const travel = el.offsetHeight - window.innerHeight
    const top = el.getBoundingClientRect().top + window.scrollY
    window.scrollTo({
      top: top + travel * ((index + 0.15) / 3),
      behavior: reducedMotion ? "auto" : "smooth",
    })
  }

  const current = CHAPTERS[chapter]

  return (
    <section
      ref={track}
      aria-label="Introducing Beds4u"
      className={reducedMotion ? "relative" : "relative h-[320vh]"}
    >
      <div
        className={
          (reducedMotion
            ? "relative h-[88svh]"
            : "sticky top-16 h-[calc(100svh-4rem)]") +
          " overflow-hidden bg-[radial-gradient(ellipse_at_68%_45%,#fbf1ec_0%,#efe8e1_45%,#e4dcd2_100%)] dark:bg-[radial-gradient(ellipse_at_68%_45%,#3a3430_0%,#24201d_55%,#181513_100%)]"
        }
      >
        {/* 3D stage: right two-thirds on desktop, top of the screen on mobile */}
        <div className="absolute inset-x-0 top-0 h-[52%] small:inset-y-0 small:left-[34%] small:h-full">
          {webgl && (
            <HeroScene
              progress={scrollYProgress}
              finish={finish}
              size={size}
              storageOpen={chapter === 2}
              showDimensions={chapter === 1}
              reducedMotion={reducedMotion}
              active={visible}
              compact={compact}
            />
          )}
        </div>

        <div className="content-container relative flex h-full flex-col justify-end pb-8 small:justify-center small:pb-0">
          <div className="max-w-md small:max-w-[30rem]">
            <motion.p
              initial={reducedMotion ? false : { opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.8, ease: "easeOut" }}
              className="mb-4 hidden text-xs uppercase tracking-[0.25em] xsmall:block text-stone-600 dark:text-stone-400"
            >
              Beds4u — fresh from the factory floor
            </motion.p>
            <motion.h1
              initial={reducedMotion ? false : { opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.9, delay: 0.1, ease: "easeOut" }}
              className="font-serif text-4xl leading-[1.05] tracking-tight text-stone-800 xsmall:text-5xl small:text-7xl dark:text-stone-100"
            >
              Well built.
              <br />
              <span className="text-stone-500 dark:text-stone-400">
                Well rested.
              </span>
            </motion.h1>
            <motion.p
              initial={reducedMotion ? false : { opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.9, delay: 0.2, ease: "easeOut" }}
              className="mt-5 hidden max-w-md text-lg leading-relaxed text-stone-600 small:block dark:text-stone-300"
            >
              &ldquo;Sleep,&rdquo; wrote Shakespeare, &ldquo;knits up the
              ravell&rsquo;d sleeve of care.&rdquo; Ours gives it somewhere
              comfortable to happen.
            </motion.p>

            {/* The chapter currently playing out in 3D */}
            <div className="mt-6 min-h-[132px] small:mt-10" aria-live="polite">
              <AnimatePresence mode="wait" initial={false}>
                <motion.div
                  key={chapter}
                  initial={reducedMotion ? false : { opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={reducedMotion ? undefined : { opacity: 0, y: -10 }}
                  transition={{ duration: 0.35, ease: "easeOut" }}
                >
                  <p className="text-xs font-medium uppercase tracking-[0.18em] text-clay-600 dark:text-clay-300">
                    {current.eyebrow}
                  </p>
                  <h2 className="mt-2 font-serif text-2xl text-stone-800 dark:text-stone-100">
                    {current.title}
                  </h2>
                  <p className="mt-1 text-sm text-stone-600 dark:text-stone-300">
                    {chapter === 0 &&
                      `Shown in ${finish.label.toLowerCase()}. `}
                    {chapter === 1 &&
                      `${size}: mattress ${BED_SIZES[size].width} × ${BED_SIZES[size].length} cm, bed ${footprint.width} × ${footprint.length} cm. `}
                    {current.body}
                  </p>
                </motion.div>
              </AnimatePresence>
            </div>

            <div className="mt-4 flex flex-wrap items-center gap-3">
              <Button asChild>
                <LocalizedClientLink href="/products/silver-ottoman">
                  Build yours <span aria-hidden>→</span>
                </LocalizedClientLink>
              </Button>
              <Button asChild variant="outline">
                <LocalizedClientLink href="/store">
                  Explore the range
                </LocalizedClientLink>
              </Button>
            </div>

            {/* Chapter rail: shows progress, and jumps to a chapter */}
            <nav aria-label="Hero chapters" className="mt-8 flex gap-2">
              {CHAPTERS.map((c, i) => (
                <button
                  key={c.title}
                  type="button"
                  onClick={() => goTo(i)}
                  aria-current={i === chapter ? "step" : undefined}
                  className="group flex min-h-[44px] items-center"
                >
                  <span className="sr-only">{c.title}</span>
                  <span
                    className={
                      "block h-1 rounded-full transition-all duration-500 " +
                      (i === chapter
                        ? "w-12 bg-clay-600"
                        : "w-6 bg-stone-400/60 group-hover:bg-stone-500")
                    }
                  />
                </button>
              ))}
            </nav>
          </div>
        </div>

        {!reducedMotion && chapter === 0 && (
          <motion.p
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 1.6 }}
            className="pointer-events-none absolute bottom-4 right-6 hidden text-xs uppercase tracking-[0.2em] text-stone-500 small:block"
          >
            Scroll to configure ↓
          </motion.p>
        )}
      </div>
    </section>
  )
}
