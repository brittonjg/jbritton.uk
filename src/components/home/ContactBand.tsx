import { linkedInUrl } from "@/lib/constants";
import Button from "@/components/ui/Button";
import { LinkedInIcon } from "@/components/ui/icons";

/** "https://www.linkedin.com/in/jgbritton/" → "linkedin.com/in/jgbritton" */
const linkedInAddress = linkedInUrl.replace(/^https?:\/\/(www\.)?/, "").replace(/\/$/, "");

/*
 * Inverse band. Uses the inverse-* tokens, which are dark in both site
 * themes, and the inverse tone of Button for its actions.
 *
 * The 1px transparent outline shows only in forced-colours mode, where the
 * fill disappears. It takes no layout space. The band isn't focusable, so it
 * never meets the global :focus-visible outline.
 *
 * In print the band is an outlined box with dark text (see #contact in
 * globals.css), and the button becomes its address: the label and icon are
 * hidden and the address shows instead, since a printed button can't be clicked.
 */
export default function ContactBand() {
  return (
    <section
      id="contact"
      aria-labelledby="contact-heading"
      className="mb-16 scroll-mt-24 rounded-lg outline outline-1 outline-transparent bg-inverse-surface px-6 py-12 text-center shadow-card sm:px-12"
    >
      <h2 id="contact-heading" className="font-display text-heading-2 text-inverse-text">
        Let&rsquo;s talk
      </h2>
      <p className="mt-3 text-inverse-text-secondary">
        Happy to talk engineering leadership, or just compare notes.
      </p>
      <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
        <Button href={linkedInUrl} tone="inverse" external>
          <LinkedInIcon className="size-4 print:hidden" />
          <span className="print:hidden">Message me on LinkedIn</span>
          <span className="hidden print:inline">{linkedInAddress}</span>
        </Button>
      </div>
    </section>
  );
}
