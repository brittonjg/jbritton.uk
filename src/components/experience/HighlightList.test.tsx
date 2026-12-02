// @vitest-environment jsdom
import { act, fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import type { Role } from "@/types/experience";
import { installMatchMedia } from "../../../test/helpers/matchMedia";
import HighlightDisclosure from "./HighlightDisclosure";
import HighlightList from "./HighlightList";
import RoleCard from "./RoleCard";

const highlights = ["Alpha", "Bravo", "Charlie", "Delta", "Echo"];
const roleLabel = "Engineer at Acme";
const REDUCED_MOTION = "(prefers-reduced-motion: reduce)";

function makeRole(overrides: Partial<Omit<Role, "company">> & Pick<Role, "title"> & { company: string }): Role {
  const { company, ...rest } = overrides;
  return {
    startDate: "2020-01",
    location: "London",
    description: "A role.",
    highlights,
    company: { name: company },
    ...rest,
  };
}

/*
 * The toggle reads "Show more" plus a visually hidden " for <role> at <company>".
 * jsdom computes its accessible name as "Show morefor ..." (it drops the space
 * inside the hidden span; browsers keep it), so these tests match the role
 * label at the end of the name and check the visible words with textContent.
 */
const toggleFor = (label: string) => screen.getByRole("button", { name: new RegExp(`for ${label}$`) });

/** The panel the toggle controls: the wrapper around the bullets past `visibleCount`. */
function panelFor(button: HTMLElement) {
  const panel = document.getElementById(button.getAttribute("aria-controls") ?? "");
  if (!panel) throw new Error("The toggle's aria-controls points at nothing");
  return panel;
}

/** The unpadded grid child inside the panel; `hidden="until-found"` goes on it. */
function contentOf(panel: HTMLElement) {
  const content = panel.firstElementChild;
  if (!content) throw new Error("The panel has no content wrapper");
  return content;
}

// jsdom implements `onbeforematch`, which the component reads to decide whether
// the browser supports hidden="until-found". Set it explicitly so each test
// states which kind of browser it is, then put jsdom's own value back.
const untilFoundOriginal = Object.getOwnPropertyDescriptor(HTMLElement.prototype, "onbeforematch");
function setUntilFoundSupport(supported: boolean) {
  if (supported) {
    Object.defineProperty(HTMLElement.prototype, "onbeforematch", {
      configurable: true,
      writable: true,
      value: null,
    });
  } else {
    Reflect.deleteProperty(HTMLElement.prototype, "onbeforematch");
  }
}

let media: ReturnType<typeof installMatchMedia>;

beforeEach(() => {
  media = installMatchMedia();
});

afterEach(() => {
  if (untilFoundOriginal) {
    Object.defineProperty(HTMLElement.prototype, "onbeforematch", untilFoundOriginal);
  } else {
    Reflect.deleteProperty(HTMLElement.prototype, "onbeforematch");
  }
});

describe("HighlightDisclosure", () => {
  it("renders every bullet in the server output, so nothing is lost without JS", () => {
    const html = renderToString(
      <HighlightDisclosure highlights={highlights} visibleCount={3} roleLabel={roleLabel} />,
    );

    for (const highlight of highlights) expect(html).toContain(highlight);
    // Until it hydrates, the extra bullets are collapsed by CSS only
    expect(html).toContain("collapsible-pending");
    expect(html).toContain('aria-expanded="false"');
  });

  it("puts only the bullets past visibleCount in the collapsible panel", () => {
    render(<HighlightDisclosure highlights={highlights} visibleCount={3} roleLabel={roleLabel} />);

    const panel = panelFor(screen.getByRole("button"));

    for (const highlight of ["Alpha", "Bravo", "Charlie"]) {
      expect(panel).not.toContainElement(screen.getByText(highlight));
    }
    for (const highlight of ["Delta", "Echo"]) {
      expect(panel).toContainElement(screen.getByText(highlight));
    }
  });

  it("expands and collapses, keeping aria-expanded, the label and inert in step", async () => {
    setUntilFoundSupport(false);
    const user = userEvent.setup();
    render(<HighlightDisclosure highlights={highlights} visibleCount={3} roleLabel={roleLabel} />);

    const toggle = () => toggleFor(roleLabel);
    expect(toggle()).toHaveTextContent(/^Show more for Engineer at Acme$/);
    expect(toggle()).toHaveAttribute("aria-expanded", "false");
    expect(panelFor(toggle())).toHaveClass("collapsible");
    expect(panelFor(toggle())).not.toHaveClass("is-open");
    // Collapsed bullets can't be tabbed to or read out
    expect(panelFor(toggle())).toHaveAttribute("inert");

    await user.click(toggle());
    expect(toggle()).toHaveTextContent(/^Show less for Engineer at Acme$/);
    expect(toggle()).toHaveAttribute("aria-expanded", "true");
    expect(panelFor(toggle())).toHaveClass("is-open");
    expect(panelFor(toggle())).not.toHaveAttribute("inert");

    await user.click(toggle());
    expect(toggle()).toHaveTextContent(/^Show more for Engineer at Acme$/);
    expect(toggle()).toHaveAttribute("aria-expanded", "false");
    expect(panelFor(toggle())).not.toHaveClass("is-open");
    expect(panelFor(toggle())).toHaveAttribute("inert");
  });

  it("opens and closes from the keyboard", async () => {
    const user = userEvent.setup();
    render(<HighlightDisclosure highlights={highlights} visibleCount={3} roleLabel={roleLabel} />);

    await user.tab();
    const button = screen.getByRole("button");
    expect(button).toHaveFocus();

    await user.keyboard("{Enter}");
    expect(button).toHaveAttribute("aria-expanded", "true");
    await user.keyboard(" ");
    expect(button).toHaveAttribute("aria-expanded", "false");
  });

  describe("in a browser that supports hidden=until-found", () => {
    beforeEach(() => setUntilFoundSupport(true));

    it("hides the collapsed bullets so find-in-page can reach them, instead of making them inert", () => {
      render(<HighlightDisclosure highlights={highlights} visibleCount={3} roleLabel={roleLabel} />);

      const panel = panelFor(screen.getByRole("button"));
      expect(contentOf(panel)).toHaveAttribute("hidden", "until-found");
      expect(panel).not.toHaveAttribute("inert");
    });

    it("reveals the bullets when opened and hides them again once the closing transition ends", async () => {
      const user = userEvent.setup();
      render(<HighlightDisclosure highlights={highlights} visibleCount={3} roleLabel={roleLabel} />);

      const button = screen.getByRole("button");
      const panel = panelFor(button);

      await user.click(button);
      expect(contentOf(panel)).not.toHaveAttribute("hidden");

      // Collapsing keeps the bullets visible while they animate away...
      await user.click(button);
      expect(button).toHaveAttribute("aria-expanded", "false");
      expect(contentOf(panel)).not.toHaveAttribute("hidden");
      expect(panel).toHaveAttribute("inert");

      // ...and conceals them when the transition on the panel itself ends
      fireEvent.transitionEnd(contentOf(panel));
      expect(contentOf(panel)).not.toHaveAttribute("hidden");
      fireEvent.transitionEnd(panel);
      expect(contentOf(panel)).toHaveAttribute("hidden", "until-found");
      expect(panel).not.toHaveAttribute("inert");
    });

    it("conceals the bullets straight away under reduced motion, with no transition to wait for", async () => {
      media.change(REDUCED_MOTION, true);
      const user = userEvent.setup();
      render(<HighlightDisclosure highlights={highlights} visibleCount={3} roleLabel={roleLabel} />);

      const button = screen.getByRole("button");
      await user.click(button);
      await user.click(button);

      expect(contentOf(panelFor(button))).toHaveAttribute("hidden", "until-found");
    });

    it("opens the list when find-in-page matches a hidden bullet", () => {
      render(<HighlightDisclosure highlights={highlights} visibleCount={3} roleLabel={roleLabel} />);

      const button = screen.getByRole("button");
      const content = contentOf(panelFor(button));
      expect(button).toHaveAttribute("aria-expanded", "false");

      act(() => {
        content.dispatchEvent(new Event("beforematch"));
      });

      expect(button).toHaveAttribute("aria-expanded", "true");
      expect(panelFor(button)).toHaveClass("is-open");
      expect(content).not.toHaveAttribute("hidden");
    });
  });
});

describe("HighlightList", () => {
  it("renders a plain list, with no button, when every bullet fits", () => {
    render(<HighlightList highlights={["One", "Two", "Three"]} roleLabel={roleLabel} />);

    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.getAllByRole("listitem")).toHaveLength(3);
  });

  it("treats a count equal to visibleCount as fitting, and one more as not", () => {
    const { unmount } = render(
      <HighlightList highlights={["One", "Two"]} visibleCount={2} roleLabel={roleLabel} />,
    );
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    unmount();

    render(<HighlightList highlights={["One", "Two", "Three"]} visibleCount={2} roleLabel={roleLabel} />);
    expect(screen.getByRole("button")).toBeInTheDocument();
    // Every bullet is still in the document. The collapsed extra is hidden
    // from the accessibility tree, so only `hidden: true` counts it.
    expect(screen.getAllByRole("listitem")).toHaveLength(2);
    expect(screen.getAllByRole("listitem", { hidden: true })).toHaveLength(3);
  });

  it("shows three bullets before the toggle by default", () => {
    render(<HighlightList highlights={highlights} roleLabel={roleLabel} />);

    const panel = panelFor(screen.getByRole("button"));
    expect(panel).not.toContainElement(screen.getByText("Charlie"));
    expect(panel).toContainElement(screen.getByText("Delta"));
  });
});

describe("toggle names across roles", () => {
  it("gives every toggle on a page its own name", () => {
    render(
      <>
        <RoleCard role={makeRole({ title: "Head of Engineering", company: "Cuvva" })} visibleHighlights={3} />
        <RoleCard role={makeRole({ title: "Engineering Manager", company: "Cuvva" })} visibleHighlights={3} />
        <RoleCard role={makeRole({ title: "Head of Engineering", company: "Acme" })} visibleHighlights={3} />
      </>,
    );

    const names = screen.getAllByRole("button").map((button) => button.textContent);
    expect(names).toHaveLength(3);
    expect(new Set(names).size).toBe(3);
    expect(names).toEqual(
      expect.arrayContaining([
        "Show more for Head of Engineering at Cuvva",
        "Show more for Engineering Manager at Cuvva",
        "Show more for Head of Engineering at Acme",
      ]),
    );
    // The role is part of each accessible name, not only the text content
    expect(toggleFor("Head of Engineering at Cuvva")).toBeInTheDocument();
    expect(toggleFor("Engineering Manager at Cuvva")).toBeInTheDocument();
    expect(toggleFor("Head of Engineering at Acme")).toBeInTheDocument();
  });

  it("gives a role whose bullets all fit no toggle", () => {
    render(
      <RoleCard
        role={makeRole({ title: "Engineer", company: "Acme", highlights: ["One", "Two", "Three"] })}
        visibleHighlights={3}
      />,
    );

    expect(screen.queryByRole("button")).not.toBeInTheDocument();
  });
});
