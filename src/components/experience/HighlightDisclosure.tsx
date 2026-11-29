"use client";

import { useEffect, useId, useRef, useState, useSyncExternalStore } from "react";
import { flushSync } from "react-dom";
import { useMounted } from "@/components/ui/useMounted";
import Bullets from "./Bullets";

interface HighlightDisclosureProps {
  highlights: string[];
  /** How many bullets to show before the "Show more" toggle. */
  visibleCount: number;
  /** Names the toggle for screen readers ("Show more for <role> at <company>"). */
  roleLabel: string;
}

// hidden="until-found" lets find-in-page and text-fragment links reveal the
// collapsed bullets. Where it isn't supported (Safari at the time of writing),
// the bullets stay collapsed and inert, as before; the CV page lists them all.
const noSubscribe = () => () => {};
const supportsUntilFound = () => "onbeforematch" in HTMLElement.prototype;
const supportsUntilFoundOnServer = () => false;

/*
 * Role highlights with a "Show more" disclosure. The extra bullets open with
 * a grid-row transition (duration-base). While collapsed they can't be reached
 * by keyboard or screen reader: hidden="until-found" once the closing
 * transition ends where the browser supports it (so Ctrl+F still finds them
 * and opens the list), otherwise inert.
 *
 * The server HTML (and the hydration render) shows every bullet, so nothing is
 * lost without JS. `.collapsible` and `inert` are applied after mount. Until
 * then, `.collapsible-pending` already collapses the extras when scripting is
 * on, so the page doesn't jump when React takes over.
 */
export default function HighlightDisclosure({ highlights, visibleCount, roleLabel }: HighlightDisclosureProps) {
  const mounted = useMounted();
  const [expanded, setExpanded] = useState(false);
  // True once the list is fully collapsed (the closing transition has ended)
  const [closed, setClosed] = useState(true);
  // True while a find-in-page reveal opens the list with no transition
  const [instant, setInstant] = useState(false);
  const untilFound = useSyncExternalStore(noSubscribe, supportsUntilFound, supportsUntilFoundOnServer);
  const panelRef = useRef<HTMLDivElement>(null);
  const moreId = useId();
  const visible = highlights.slice(0, visibleCount);
  const more = highlights.slice(visibleCount);
  const concealed = mounted && untilFound && !expanded && closed;

  // React treats `hidden` as a boolean, so set the "until-found" value directly.
  useEffect(() => {
    const panel = panelRef.current;
    if (!panel || !untilFound) return;
    if (concealed) panel.setAttribute("hidden", "until-found");
    else panel.removeAttribute("hidden");
  }, [untilFound, concealed]);

  // Find-in-page matched a hidden bullet: the browser removes `hidden` itself;
  // open the list so the button and aria-expanded agree. The browser scrolls to
  // the match as soon as this handler returns, so flushSync renders the open
  // list (without the height transition) first.
  useEffect(() => {
    const panel = panelRef.current;
    if (!panel || !untilFound) return;
    const onBeforeMatch = () => {
      flushSync(() => {
        setInstant(true);
        setExpanded(true);
        setClosed(false);
      });
      requestAnimationFrame(() => setInstant(false));
    };
    panel.addEventListener("beforematch", onBeforeMatch);
    return () => panel.removeEventListener("beforematch", onBeforeMatch);
  }, [untilFound]);

  function toggle() {
    if (expanded) {
      setExpanded(false);
      // With no transition to wait for, it is closed straight away
      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) setClosed(true);
    } else {
      setExpanded(true);
      setClosed(false);
    }
  }

  return (
    <div className="mt-3">
      <Bullets items={visible} />
      <div
        id={moreId}
        className={mounted ? `collapsible ${expanded ? "is-open" : ""}` : "collapsible-pending"}
        data-instant={instant || undefined}
        inert={mounted && !expanded && !concealed}
        onTransitionEnd={(event) => {
          if (event.target === event.currentTarget && !expanded) setClosed(true);
        }}
      >
        {/* hidden="until-found" goes on this unpadded grid child */}
        <div ref={panelRef}>
          <div className="pt-1">
            <Bullets items={more} />
          </div>
        </div>
      </div>
      {/* Without scripting the toggle does nothing, and every bullet is already shown */}
      <button
        type="button"
        aria-expanded={expanded}
        aria-controls={moreId}
        onClick={toggle}
        className="mt-2 inline-flex min-h-11 items-center gap-1 text-button text-accent transition-colors duration-fast hover:text-accent-hover [@media(scripting:none)]:hidden"
      >
        {expanded ? "Show less" : "Show more"}
        <span className="sr-only"> for {roleLabel}</span>
        <svg
          xmlns="http://www.w3.org/2000/svg"
          viewBox="0 0 20 20"
          fill="currentColor"
          aria-hidden="true"
          className={`size-4 transition-transform duration-base ${expanded ? "rotate-180" : ""}`}
        >
          <path
            fillRule="evenodd"
            d="M5.22 8.22a.75.75 0 0 1 1.06 0L10 11.94l3.72-3.72a.75.75 0 1 1 1.06 1.06l-4.25 4.25a.75.75 0 0 1-1.06 0L5.22 9.28a.75.75 0 0 1 0-1.06Z"
            clipRule="evenodd"
          />
        </svg>
      </button>
    </div>
  );
}
