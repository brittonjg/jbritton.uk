// @vitest-environment jsdom
import { act, fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { AnchorHTMLAttributes, ReactNode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { installMatchMedia } from "../../../test/helpers/matchMedia";
import Header from "./Header";

const router = vi.hoisted(() => ({ pathname: "/" }));

vi.mock("next/navigation", () => ({
  usePathname: () => router.pathname,
}));

// next/link needs the App Router's context to navigate. A plain anchor keeps
// Header's own onClick, which is what these tests are about, and stops jsdom
// trying to follow the href.
vi.mock("next/link", () => ({
  default: ({
    href,
    children,
    onClick,
    ...rest
  }: AnchorHTMLAttributes<HTMLAnchorElement> & { href: string; children?: ReactNode }) => (
    <a
      href={href}
      {...rest}
      onClick={(event) => {
        onClick?.(event);
        event.preventDefault();
      }}
    >
      {children}
    </a>
  ),
}));

const WIDE = "(width >= 40rem)";

let media: ReturnType<typeof installMatchMedia>;

beforeEach(() => {
  router.pathname = "/";
  media = installMatchMedia();
});

afterEach(() => {
  vi.restoreAllMocks();
});

const menuButton = () => screen.getByRole("button", { name: /^(Open|Close) menu$/ });
const menuPanel = () => {
  const panel = document.getElementById(menuButton().getAttribute("aria-controls") ?? "");
  if (!panel) throw new Error("The menu button's aria-controls points at nothing");
  return panel;
};

async function openMenu(user: ReturnType<typeof userEvent.setup>) {
  await user.click(menuButton());
  expect(menuButton()).toHaveAttribute("aria-expanded", "true");
}

describe("Header menu", () => {
  it("starts closed", () => {
    render(<Header />);

    expect(menuButton()).toHaveAccessibleName("Open menu");
    expect(menuButton()).toHaveAttribute("aria-expanded", "false");
    expect(menuPanel()).not.toHaveClass("is-open");
  });

  it("opens and closes with the menu button", async () => {
    const user = userEvent.setup();
    const { container } = render(<Header />);

    await user.click(menuButton());
    expect(menuButton()).toHaveAccessibleName("Close menu");
    expect(menuButton()).toHaveAttribute("aria-expanded", "true");
    expect(menuPanel()).toHaveClass("is-open");
    expect(container.querySelector("header")).toHaveClass("is-menu-open");

    await user.click(menuButton());
    expect(menuButton()).toHaveAccessibleName("Open menu");
    expect(menuButton()).toHaveAttribute("aria-expanded", "false");
    expect(menuPanel()).not.toHaveClass("is-open");
    expect(container.querySelector("header")).not.toHaveClass("is-menu-open");
  });

  it("closes on Escape and returns focus to the menu button", async () => {
    const user = userEvent.setup();
    render(<Header />);
    await openMenu(user);

    // Focus sits in the panel, so landing on the button proves it was moved
    const link = screen.getByRole("link", { name: "Experience" });
    link.focus();
    expect(link).toHaveFocus();

    await user.keyboard("{Escape}");

    expect(menuButton()).toHaveAttribute("aria-expanded", "false");
    expect(menuButton()).toHaveFocus();
  });

  it("leaves focus alone when Escape is pressed with the menu closed", async () => {
    const user = userEvent.setup();
    render(<Header />);

    const link = screen.getByRole("link", { name: "Experience" });
    link.focus();
    await user.keyboard("{Escape}");

    expect(link).toHaveFocus();
  });

  it.each([["Writing"], ["Get in touch"], ["JB"]])("closes when the %s link is clicked", async (name) => {
    const user = userEvent.setup();
    render(<Header />);
    await openMenu(user);

    await user.click(screen.getByRole("link", { name }));

    expect(menuButton()).toHaveAttribute("aria-expanded", "false");
    expect(menuPanel()).not.toHaveClass("is-open");
  });

  it("closes on a press outside the header", async () => {
    const user = userEvent.setup();
    render(<Header />);
    await openMenu(user);

    await user.click(document.body);

    expect(menuButton()).toHaveAttribute("aria-expanded", "false");
  });

  it("stays open on a press inside the header", async () => {
    const user = userEvent.setup();
    render(<Header />);
    await openMenu(user);

    await user.click(screen.getByRole("navigation", { name: "Main" }));

    expect(menuButton()).toHaveAttribute("aria-expanded", "true");
  });

  it("closes when the route changes", async () => {
    const user = userEvent.setup();
    const { rerender } = render(<Header />);
    await openMenu(user);

    router.pathname = "/blog";
    rerender(<Header />);

    expect(menuButton()).toHaveAttribute("aria-expanded", "false");
  });

  it("closes when the window widens to the inline nav", async () => {
    const user = userEvent.setup();
    render(<Header />);
    await openMenu(user);

    act(() => media.change(WIDE, true));

    expect(menuButton()).toHaveAttribute("aria-expanded", "false");
  });

  it("stops listening for Escape and outside presses once it is closed", async () => {
    const user = userEvent.setup();
    const add = vi.spyOn(document, "addEventListener");
    const remove = vi.spyOn(document, "removeEventListener");
    render(<Header />);

    await openMenu(user);
    expect(add).toHaveBeenCalledWith("keydown", expect.any(Function));
    expect(add).toHaveBeenCalledWith("pointerdown", expect.any(Function));

    await user.click(menuButton());
    expect(remove).toHaveBeenCalledWith("keydown", expect.any(Function));
    expect(remove).toHaveBeenCalledWith("pointerdown", expect.any(Function));
  });

  it("removes its listeners when it unmounts", () => {
    const { unmount } = render(<Header />);
    expect(media.listenerCount(WIDE)).toBe(1);

    unmount();

    expect(media.listenerCount(WIDE)).toBe(0);
  });
});

describe("Header navigation", () => {
  it("marks the current page", () => {
    router.pathname = "/experience";
    render(<Header />);

    expect(screen.getByRole("link", { name: "Experience" })).toHaveAttribute("aria-current", "page");
    expect(screen.getByRole("link", { name: "Home" })).not.toHaveAttribute("aria-current");
    expect(screen.getByRole("link", { name: "Writing" })).not.toHaveAttribute("aria-current");
  });

  it("marks the section, not the page, on a nested route", () => {
    router.pathname = "/blog/some-post";
    render(<Header />);

    expect(screen.getByRole("link", { name: "Writing" })).toHaveAttribute("aria-current", "true");
    expect(screen.getByRole("link", { name: "Home" })).not.toHaveAttribute("aria-current");
  });

  it("marks only Home on the home page", () => {
    render(<Header />);

    expect(screen.getByRole("link", { name: "Home" })).toHaveAttribute("aria-current", "page");
    expect(screen.getByRole("link", { name: "CV" })).not.toHaveAttribute("aria-current");
  });

  it("adds is-scrolled once the page has scrolled past 8px", () => {
    const { container } = render(<Header />);
    const header = container.querySelector("header");
    expect(header).not.toHaveClass("is-scrolled");

    act(() => {
      Object.defineProperty(window, "scrollY", { configurable: true, value: 9 });
      fireEvent.scroll(window);
    });
    expect(header).toHaveClass("is-scrolled");

    act(() => {
      Object.defineProperty(window, "scrollY", { configurable: true, value: 8 });
      fireEvent.scroll(window);
    });
    expect(header).not.toHaveClass("is-scrolled");
  });
});
