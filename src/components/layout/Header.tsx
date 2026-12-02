"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { navItems } from "@/lib/constants";
import ThemeToggle from "@/components/ui/ThemeToggle";
import Button from "@/components/ui/Button";
import MobileMenu, { MenuButton } from "./MobileMenu";

const MENU_ID = "site-menu";
const SCROLL_THRESHOLD = 8;

// Scroll position as an external store: true once the page has scrolled 8px.
function subscribeToScroll(callback: () => void) {
  window.addEventListener("scroll", callback, { passive: true });
  return () => window.removeEventListener("scroll", callback);
}
const getScrolled = () => window.scrollY > SCROLL_THRESHOLD;
const getServerScrolled = () => false;

function isActive(pathname: string, href: string) {
  if (href === "/") return pathname === "/";
  return pathname === href || pathname.startsWith(`${href}/`);
}

export default function Header() {
  const pathname = usePathname();
  const [menuOpen, setMenuOpen] = useState(false);
  const [menuPathname, setMenuPathname] = useState(pathname);
  const headerRef = useRef<HTMLElement>(null);
  const menuButtonRef = useRef<HTMLButtonElement>(null);
  const scrolled = useSyncExternalStore(subscribeToScroll, getScrolled, getServerScrolled);

  // A route change closes the menu. Adjusting state while rendering (rather
  // than in an effect) avoids painting one frame with the old menu state.
  if (pathname !== menuPathname) {
    setMenuPathname(pathname);
    setMenuOpen(false);
  }

  const closeMenu = () => setMenuOpen(false);

  // While the menu is open: Escape closes it and returns focus to the menu
  // button; a press anywhere outside the header closes it too.
  useEffect(() => {
    if (!menuOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setMenuOpen(false);
        menuButtonRef.current?.focus();
      }
    };
    const onPointerDown = (event: PointerEvent) => {
      if (event.target instanceof Node && !headerRef.current?.contains(event.target)) {
        setMenuOpen(false);
      }
    };
    document.addEventListener("keydown", onKeyDown);
    document.addEventListener("pointerdown", onPointerDown);
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.removeEventListener("pointerdown", onPointerDown);
    };
  }, [menuOpen]);

  // Widening past the mobile breakpoint closes the menu. 40rem is Tailwind's
  // sm breakpoint, so this follows the visitor's text size like the CSS does.
  useEffect(() => {
    const query = window.matchMedia("(width >= 40rem)");
    const onChange = () => query.matches && setMenuOpen(false);
    query.addEventListener("change", onChange);
    return () => query.removeEventListener("change", onChange);
  }, []);

  return (
    <header
      ref={headerRef}
      className={`header sticky top-0 z-50 border-b border-border bg-surface/90 backdrop-blur-md ${
        scrolled ? "is-scrolled" : ""
      } ${menuOpen ? "is-menu-open" : ""}`}
    >
      {/*
        One row of flex items, in source order: mark, menu button, nav panel,
        call to action, theme toggle. Tab order follows the source, and so does
        the visual order, so the two agree (WCAG 2.4.3):
        - sm and up: mark, nav, call to action, theme toggle (the menu button is
          hidden).
        - below sm, menu closed: mark, menu button, call to action (pushed
          right), theme toggle. The closed panel is visibility: hidden, so Tab
          skips it.
        - below sm, menu open: the panel opens on its own row below, and Tab goes
          menu button, panel links, call to action, theme toggle. That is the
          usual disclosure pattern; the panel is the one item that sits
          visually after the controls it precedes in the source (order-last).
      */}
      <div className="mx-auto flex max-w-reading flex-wrap items-center gap-x-2 px-6">
        <Link
          href="/"
          onClick={closeMenu}
          className="inline-flex h-17 min-w-11 items-center justify-center font-display text-mark text-text-primary hover:text-accent sm:mr-4"
        >
          JB
        </Link>

        <div className="sm:hidden">
          <MenuButton
            open={menuOpen}
            controls={MENU_ID}
            onClick={() => setMenuOpen((open) => !open)}
            buttonRef={menuButtonRef}
          />
        </div>

        {/* The only copy of the nav: inline from sm (40rem), a panel below it. */}
        <MobileMenu
          id={MENU_ID}
          open={menuOpen}
          className="order-last basis-full sm:order-none sm:mr-auto sm:basis-auto"
        >
          <nav aria-label="Main">
            <ul className="flex flex-col px-2 pb-4 sm:flex-row sm:items-center sm:gap-6 sm:px-0 sm:pb-0">
              {navItems.map((item) => {
                const current = pathname === item.href;
                const active = isActive(pathname, item.href);
                return (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      aria-current={current ? "page" : active ? "true" : undefined}
                      onClick={closeMenu}
                      className={`group/nav inline-flex min-h-11 min-w-11 items-center justify-start text-nav transition-colors duration-fast hover:text-accent sm:justify-center ${
                        active ? "text-accent" : "text-text-secondary"
                      }`}
                    >
                      {/* Underline sits on the label, so it matches the text width */}
                      <span
                        className={`relative py-1 after:absolute after:inset-x-0 after:bottom-0 after:h-0.5 after:origin-left after:rounded-full after:bg-accent-decor after:transition-transform after:duration-fast ${
                          active ? "after:scale-x-100" : "after:scale-x-0 group-hover/nav:after:scale-x-100"
                        }`}
                      >
                        {item.label}
                      </span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </nav>
        </MobileMenu>

        <div className="ml-auto sm:ml-0">
          <Button href="/#contact" size="sm" onClick={closeMenu}>
            Get in touch
          </Button>
        </div>

        <div>
          <ThemeToggle />
        </div>
      </div>
    </header>
  );
}
