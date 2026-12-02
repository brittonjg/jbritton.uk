// @vitest-environment jsdom
import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import Tag from "@/components/ui/Tag";

describe("Tag", () => {
  it("renders its label", () => {
    render(<Tag label="Engineering" />);
    expect(screen.getByText("Engineering")).toBeInTheDocument();
  });

  // Forced colours drop the fill, so the pill keeps a transparent 1px outline
  // for the system to draw (no layout space, so no padding change). Print
  // recolours it.
  it("has a transparent 1px outline and the tag class", () => {
    render(<Tag label="Engineering" />);
    const tag = screen.getByText("Engineering");
    expect(tag).toHaveClass("tag", "outline", "outline-1", "outline-transparent");
  });
});
