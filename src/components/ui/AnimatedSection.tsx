"use client";

import { useEffect, useRef } from "react";

interface AnimatedSectionProps {
  children: React.ReactNode;
  className?: string;
}

// Every section's effect runs in the same commit. Each one queues itself here,
// and a microtask then reads all their positions before any of them writes a
// class, so the page lays out once instead of once per section.
interface QueuedSection {
  el: HTMLElement;
  /** Called with true if the section starts below the fold. */
  decide: (belowFold: boolean) => void;
}

let queue: QueuedSection[] = [];

function flushQueue() {
  const sections = queue;
  queue = [];
  const viewportHeight = window.innerHeight;
  // Measure every section before deciding any: a decision adds a class, which
  // would force a fresh layout for the next measurement.
  const measured = sections.map(({ el, decide }) => ({
    decide,
    belowFold: el.getBoundingClientRect().top >= viewportHeight,
  }));
  for (const { decide, belowFold } of measured) decide(belowFold);
}

function queueSection(section: QueuedSection) {
  if (queue.push(section) === 1) queueMicrotask(flushQueue);
}

/*
 * Section reveal: fades in and rises 8px (duration-slow, ease-standard) the
 * first time the section scrolls into view, then never again.
 *
 * The hidden starting state is added here, only for sections that start
 * below the fold, so content stays visible if this script never runs. Under
 * reduced motion nothing is hidden or animated (see .reveal in globals.css).
 */
export default function AnimatedSection({ children, className }: AnimatedSectionProps) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el || !("IntersectionObserver" in window)) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    let observer: IntersectionObserver | undefined;
    let cancelled = false;

    queueSection({
      el,
      decide: (belowFold) => {
        // Already on screen at load: leave it alone rather than flash it.
        if (cancelled || !belowFold) return;

        el.classList.add("reveal");

        observer = new IntersectionObserver(
          ([entry]) => {
            if (entry?.isIntersecting) {
              el.classList.add("is-revealed");
              observer?.disconnect();
            }
          },
          { rootMargin: "0px 0px -10% 0px" },
        );
        observer.observe(el);
      },
    });

    return () => {
      cancelled = true;
      observer?.disconnect();
    };
  }, []);

  return (
    <div ref={ref} className={className}>
      {children}
    </div>
  );
}
