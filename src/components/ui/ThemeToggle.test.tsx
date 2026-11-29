// @vitest-environment jsdom
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import ThemeToggle from "./ThemeToggle";

const theme = vi.hoisted(() => ({
  resolvedTheme: "light" as string | undefined,
  setTheme: vi.fn<(theme: string) => void>(),
}));

vi.mock("next-themes", () => ({
  useTheme: () => ({ resolvedTheme: theme.resolvedTheme, setTheme: theme.setTheme }),
}));

// Document already declares startViewTransition as required, so view it
// through a type where tests can add and remove it.
const doc = document as unknown as { startViewTransition?: unknown };

beforeEach(() => {
  theme.resolvedTheme = "light";
  theme.setTheme.mockReset();
});

afterEach(() => {
  const root = document.documentElement;
  root.classList.remove("light", "dark");
  root.style.removeProperty("color-scheme");
  delete doc.startViewTransition;
});

describe("ThemeToggle", () => {
  it.each([
    ["light", "Switch to dark theme"],
    ["dark", "Switch to light theme"],
  ])("names the theme it switches to: %s now, so %s", (current, label) => {
    theme.resolvedTheme = current;
    render(<ThemeToggle />);

    expect(screen.getByRole("button", { name: label })).toBeEnabled();
  });

  it("offers dark while the theme is still unresolved", () => {
    theme.resolvedTheme = undefined;
    render(<ThemeToggle />);

    expect(screen.getByRole("button", { name: "Switch to dark theme" })).toBeInTheDocument();
  });

  it("is disabled and unspecific in the server output, before the theme is known", () => {
    const html = renderToString(<ThemeToggle />);

    expect(html).toContain('aria-label="Switch theme"');
    expect(html).toContain("disabled");
  });

  it.each([
    ["light", "dark"],
    ["dark", "light"],
  ])("switches %s to %s when clicked", async (current, next) => {
    theme.resolvedTheme = current;
    const user = userEvent.setup();
    render(<ThemeToggle />);

    await user.click(screen.getByRole("button"));

    expect(theme.setTheme).toHaveBeenCalledTimes(1);
    expect(theme.setTheme).toHaveBeenCalledWith(next);
  });

  it("puts the new theme on <html> straight away, ahead of next-themes' own effect", async () => {
    const user = userEvent.setup();
    document.documentElement.classList.add("light");
    render(<ThemeToggle />);

    await user.click(screen.getByRole("button"));

    const root = document.documentElement;
    expect(root).toHaveClass("dark");
    expect(root).not.toHaveClass("light");
    expect(root.style.colorScheme).toBe("dark");
  });

  it("switches through a View Transition where the browser has one", async () => {
    const startViewTransition = vi.fn((update: () => void) => {
      update();
      return { finished: Promise.resolve() };
    });
    doc.startViewTransition = startViewTransition;
    const user = userEvent.setup();
    render(<ThemeToggle />);

    await user.click(screen.getByRole("button"));

    expect(startViewTransition).toHaveBeenCalledTimes(1);
    expect(theme.setTheme).toHaveBeenCalledTimes(1);
    expect(theme.setTheme).toHaveBeenCalledWith("dark");
  });

  it("changes the theme only inside the View Transition's callback", async () => {
    // The browser snapshots the old page, then runs the callback, then snapshots the new one
    const startViewTransition = vi.fn(() => ({ finished: Promise.resolve() }));
    doc.startViewTransition = startViewTransition;
    const user = userEvent.setup();
    render(<ThemeToggle />);

    await user.click(screen.getByRole("button"));

    expect(startViewTransition).toHaveBeenCalledTimes(1);
    expect(theme.setTheme).not.toHaveBeenCalled();
  });
});
