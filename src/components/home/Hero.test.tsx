// @vitest-environment jsdom
import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import Hero from "./Hero";

const delayOf = (el: Element) => (el as HTMLElement).style.getPropertyValue("--enter-delay");

describe("Hero entrance", () => {
  // The portrait and the name are painted from the first frame: no fade, no rise.
  it("leaves the portrait and the name out of the entrance", () => {
    const { container } = render(<Hero />);

    const portrait = screen.getByRole("img", { name: /Portrait of/ });
    expect(portrait.closest(".hero-enter")).toBeNull();
    expect(screen.getByRole("heading", { level: 1 })).not.toHaveClass("hero-enter");
    // The ring still draws
    expect(container.querySelector(".hero-ring")).toBeInTheDocument();
  });

  it("staggers the role line, bio, buttons and social links by 120ms from 0", () => {
    const { container } = render(<Hero />);

    const steps = Array.from(container.querySelectorAll(".hero-enter")).map(delayOf);
    expect(steps).toEqual(["0ms", "120ms", "240ms", "360ms"]);
  });

  it("underlines the company link", () => {
    render(<Hero />);

    expect(screen.getByRole("link", { name: /^Cuvva/ })).toHaveClass("inline-link", "tap-target");
  });
});
