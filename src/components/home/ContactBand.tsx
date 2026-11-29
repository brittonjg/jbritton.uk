import { linkedInUrl } from "@/lib/constants";
import Button from "@/components/ui/Button";
import { LinkedInIcon } from "@/components/ui/icons";

/*
 * Inverse band. Uses the inverse-* tokens, which are dark in both site
 * themes, and the inverse tone of Button for its actions.
 */
export default function ContactBand() {
  return (
    <section
      id="contact"
      aria-labelledby="contact-heading"
      className="mb-16 scroll-mt-24 rounded-lg bg-inverse-surface px-6 py-12 text-center shadow-card sm:px-12"
    >
      <h2 id="contact-heading" className="font-display text-heading-2 text-inverse-text">
        Let&rsquo;s talk
      </h2>
      <p className="mt-3 text-inverse-text-secondary">
        Happy to talk engineering leadership, or just compare notes.
      </p>
      <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
        <Button href={linkedInUrl} tone="inverse" external>
          <LinkedInIcon className="size-4" />
          Message me on LinkedIn
        </Button>
      </div>
    </section>
  );
}
