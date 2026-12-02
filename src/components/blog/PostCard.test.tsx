// @vitest-environment jsdom
import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import PostCard from "./PostCard";

describe("PostCard", () => {
  // Forced colours drop the pill's fill, so it keeps a transparent 1px outline.
  it("gives the Substack pill a transparent 1px outline", () => {
    render(
      <PostCard
        post={{
          source: "substack",
          title: "On building teams",
          link: "https://brittonj.substack.com/p/on-building-teams",
          date: "2026-03-01",
          excerpt: "Notes.",
        }}
      />,
    );

    expect(screen.getByText("Substack")).toHaveClass("tag", "outline", "outline-1", "outline-transparent");
  });
});
