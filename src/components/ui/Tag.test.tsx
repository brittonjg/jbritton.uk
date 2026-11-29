// @vitest-environment jsdom
import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import Tag from "@/components/ui/Tag";

describe("Tag", () => {
  it("renders its label", () => {
    render(<Tag label="Engineering" />);
    expect(screen.getByText("Engineering")).toBeInTheDocument();
  });
});
