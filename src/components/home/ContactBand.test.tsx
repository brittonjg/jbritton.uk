// @vitest-environment jsdom
import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import ContactBand from "./ContactBand";

describe("ContactBand", () => {
  it("has a transparent 1px outline for forced-colours mode", () => {
    const { container } = render(<ContactBand />);

    expect(container.querySelector("#contact")).toHaveClass("outline", "outline-1", "outline-transparent");
  });

  // Print: the button is plain text showing the address. On screen the label
  // shows and the address is hidden.
  it("holds the LinkedIn address for print, hidden on screen", () => {
    render(<ContactBand />);

    const address = screen.getByText("linkedin.com/in/jgbritton");
    expect(address).toHaveClass("hidden", "print:inline");
    expect(screen.getByText("Message me on LinkedIn")).toHaveClass("print:hidden");
  });
});
