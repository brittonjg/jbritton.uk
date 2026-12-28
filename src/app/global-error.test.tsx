// @vitest-environment jsdom
import { render, screen } from "@testing-library/react";
import { captureException } from "@sentry/nextjs";
import { expect, it, vi } from "vitest";
import GlobalError from "./global-error";

vi.mock("@sentry/nextjs", () => ({ captureException: vi.fn() }));

it("reports the error and offers a reload", () => {
  const error = new Error("render failed");
  render(<GlobalError error={error} />, { container: document });

  expect(captureException).toHaveBeenCalledWith(error);
  expect(screen.getByRole("heading", { name: "Something went wrong" })).toBeInTheDocument();
  expect(screen.getByRole("button", { name: "Reload page" })).toBeInTheDocument();
});
