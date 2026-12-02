// @vitest-environment jsdom
import { act, render, screen } from "@testing-library/react";
import { hydrateRoot } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import Duration from "./Duration";
import LiveDuration from "./LiveDuration";

// Start 2023-01, "now" 2026-06: 41 whole months.
const START = "2023-01";
const BUILD_TIME = "1 yr 1 mo"; // what the build printed, deliberately not the live answer
const LIVE = "3 yr 5 mo";

/** Sets only the clock, so React's scheduler keeps its real timers. */
function setNow(year: number, month: number, day: number, hours = 0, minutes = 0, seconds = 0) {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date(year, month, day, hours, minutes, seconds));
}

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe("Duration", () => {
  describe("for a role that has ended", () => {
    it("renders the length it was given as plain text", () => {
      const { container } = render(<Duration startDate="2018-01" endDate="2020-03" initial="2 yr 2 mo" />);

      expect(container).toHaveTextContent(/^2 yr 2 mo$/);
    });

    it("never recalculates it, whatever the date", () => {
      setNow(2030, 0, 1);
      const { container } = render(<Duration startDate="2018-01" endDate="2020-03" initial="2 yr 2 mo" />);

      expect(container).toHaveTextContent(/^2 yr 2 mo$/);
    });

    it("renders no element of its own, so there is nothing to hydrate", () => {
      const { container } = render(<Duration startDate="2018-01" endDate="2020-03" initial="2 yr 2 mo" />);

      expect(container.children).toHaveLength(0);
    });
  });

  describe("for a role that is current", () => {
    beforeEach(() => setNow(2026, 5, 15));

    it("prints the build-time length in the server output", () => {
      const html = renderToString(<Duration startDate={START} initial={BUILD_TIME} />);

      expect(html).toBe(BUILD_TIME);
    });

    it("shows the live length in the browser", () => {
      const { container } = render(<Duration startDate={START} initial={BUILD_TIME} />);

      expect(container).toHaveTextContent(new RegExp(`^${LIVE}$`));
    });
  });
});

describe("LiveDuration", () => {
  beforeEach(() => setNow(2026, 5, 15));

  it("hydrates from the build-time text to the live value without a mismatch", async () => {
    const error = vi.spyOn(console, "error").mockImplementation(() => {});
    const container = document.createElement("div");
    document.body.append(container);
    container.innerHTML = renderToString(
      <p>
        <LiveDuration startDate={START} initial={BUILD_TIME} />
      </p>,
    );
    expect(container).toHaveTextContent(BUILD_TIME);

    await act(async () => {
      hydrateRoot(
        container,
        <p>
          <LiveDuration startDate={START} initial={BUILD_TIME} />
        </p>,
      );
    });

    expect(container).toHaveTextContent(LIVE);
    expect(container).not.toHaveTextContent(BUILD_TIME);
    expect(error).not.toHaveBeenCalled();
    container.remove();
  });

  it("recalculates at month resolution, so the first of the month counts", () => {
    setNow(2026, 5, 1, 0, 0, 0);
    const { unmount } = render(<LiveDuration startDate={START} initial={BUILD_TIME} />);
    expect(screen.getByText(LIVE)).toBeInTheDocument();
    unmount();

    setNow(2026, 4, 31, 23, 59, 59);
    render(<LiveDuration startDate={START} initial={BUILD_TIME} />);
    expect(screen.getByText("3 yr 4 mo")).toBeInTheDocument();
  });

  it("counts the same months in a time zone ahead of UTC", () => {
    // dates.ts promises the same answer in every zone. Local midnight on 1 June
    // in London (BST) is still 31 May in UTC.
    const original = process.env.TZ;
    process.env.TZ = "Europe/London";
    try {
      expect(new Date(2026, 5, 1).getUTCMonth()).toBe(4); // the zone took effect
      setNow(2026, 5, 15);
      render(<LiveDuration startDate={START} initial={BUILD_TIME} />);
      expect(screen.getByText(LIVE)).toBeInTheDocument();
    } finally {
      if (original === undefined) delete process.env.TZ;
      else process.env.TZ = original;
    }
  });
});
