import { cvPdfPath, siteConfig } from "@/lib/constants";
import SocialLinks from "@/components/ui/SocialLinks";
import Button from "@/components/ui/Button";
import { DownloadIcon } from "@/components/ui/icons";

/** Portrait files from scripts/generate-portrait.mjs (1x, 2x and 3x widths). */
const portraitWidths = [160, 320, 480];
const portraitSizes = "(width >= 40rem) 160px, 144px";

function portraitSrcSet(format: "avif" | "webp" | "jpg") {
  return portraitWidths
    .map((w) => `/images/portrait/selfie-${w}.${format} ${w}w`)
    .join(", ");
}

/**
 * Hero entrance: the role line, bio, buttons and social links fade in and rise
 * 8px, staggered by 120ms from 0. The portrait and the name aren't part of it:
 * they are painted from the first frame (the ring still draws round the
 * portrait).
 */
function enter(step: number) {
  return { "--enter-delay": `${step * 120}ms` } as React.CSSProperties;
}

export default function Hero() {
  return (
    <section className="flex flex-col items-center justify-center py-16 text-center sm:py-24">
      <div className="relative size-36 sm:size-40">
        <div className="size-full overflow-hidden rounded-full shadow-avatar">
          {/* The portrait is the largest image above the fold, so it loads first
              (fetchPriority) and is never lazy. Browsers without AVIF or WebP
              fall back to the JPEG. */}
          <picture className="block size-full">
            <source type="image/avif" srcSet={portraitSrcSet("avif")} sizes={portraitSizes} />
            <source type="image/webp" srcSet={portraitSrcSet("webp")} sizes={portraitSizes} />
            <img
              src="/images/portrait/selfie-160.jpg"
              srcSet={portraitSrcSet("jpg")}
              sizes={portraitSizes}
              alt="Portrait of James Britton"
              width={160}
              height={160}
              fetchPriority="high"
              className="size-full object-cover"
            />
          </picture>
        </div>
        {/* Ring draws in from the top: r 87 in a 176 viewBox, 8px outside the photo */}
        <svg viewBox="0 0 176 176" aria-hidden="true" className="hero-ring">
          <circle
            cx="88"
            cy="88"
            r="87"
            fill="none"
            strokeWidth="2"
            className="stroke-accent-decor"
          />
        </svg>
      </div>
      <h1 className="mt-8 font-display text-heading-1 text-text-primary sm:text-display">
        {siteConfig.name}
      </h1>
      <p className="hero-enter mt-4 text-body-large font-semibold text-text-secondary" style={enter(0)}>
        {siteConfig.jobTitle} at{" "}
        <a
          href={siteConfig.companyUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="tap-target inline-link"
        >
          {siteConfig.company}
          <span className="sr-only"> (opens in a new tab)</span>
        </a>
      </p>
      <p className="hero-enter mt-3 max-w-lg text-body-large text-balance text-text-secondary" style={enter(1)}>
        These days that&rsquo;s mostly aligning the leadership team, growing people,
        improving how we deliver and keeping us honest on our goals. I&rsquo;m still{" "}
        <span className="whitespace-nowrap">hands-on</span> technically, from planning
        through to code.
      </p>
      <div
        className="hero-enter mt-8 flex flex-wrap items-center justify-center gap-3"
        style={enter(2)}
      >
        <Button href="/#contact">Get in touch</Button>
        <Button href={cvPdfPath} variant="secondary" download>
          <DownloadIcon className="size-4" />
          Download CV
        </Button>
      </div>
      <div className="hero-enter mt-6" style={enter(3)}>
        <SocialLinks />
      </div>
    </section>
  );
}
