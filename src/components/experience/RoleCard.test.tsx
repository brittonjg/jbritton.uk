// @vitest-environment jsdom
import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import type { Role } from "@/types/experience";
import RoleCard from "./RoleCard";

const role = (company: Role["company"]): Role => ({
  title: "Engineer",
  company,
  startDate: "2020-01",
  endDate: "2021-01",
  location: "London",
  description: "A role.",
});

describe("RoleCard company name", () => {
  // SC 1.4.1: colour alone can't mark a link inside text, so a linked name is
  // underlined. An unlinked one stays plain accent text, which tells the two apart.
  it("underlines a linked company name", () => {
    render(<RoleCard role={role({ name: "Acme", url: "https://acme.example" })} />);

    const link = screen.getByRole("link", { name: /^Acme/ });
    expect(link).toHaveClass("inline-link");
  });

  it("leaves an unlinked company name as plain accent text", () => {
    render(<RoleCard role={role({ name: "Acme" })} />);

    expect(screen.queryByRole("link")).not.toBeInTheDocument();
    const name = screen.getByText("Acme");
    expect(name).toHaveClass("text-accent");
    expect(name).not.toHaveClass("inline-link");
  });
});
