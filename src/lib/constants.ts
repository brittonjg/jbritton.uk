const jobTitle = "Head of Engineering";
const company = "Cuvva";

export const siteConfig = {
  name: "James Britton",
  jobTitle,
  company,
  companyUrl: "https://www.cuvva.com",
  /** Short form, e.g. under the name on the CV. */
  title: `${jobTitle} @ ${company}`,
  /** Sentence form, e.g. "Head of Engineering at Cuvva". */
  role: `${jobTitle} at ${company}`,
  description: `${jobTitle} at ${company}. Building teams that ship great products`,
  url: "https://jbritton.uk",
  locale: "en_GB",
};

export const linkedInUrl = "https://www.linkedin.com/in/jgbritton/";

export const cvPdfPath = "/pdf/JBrittonCV.pdf";

export const socialLinks = [
  {
    name: "LinkedIn",
    url: linkedInUrl,
    icon: "linkedin",
  },
  {
    name: "GitHub",
    url: "https://github.com/brittonjg",
    icon: "github",
  },
  {
    name: "Instagram",
    url: "https://www.instagram.com/britton.jg/",
    icon: "instagram",
  },
  {
    name: "Last.fm",
    url: "https://www.last.fm/user/mcdillon",
    icon: "lastfm",
    /** Shown as a footer text link only, not in the icon row. */
    footerOnly: true,
  },
] as const;

export const navItems = [
  { label: "Home", href: "/" },
  { label: "Writing", href: "/blog" },
  { label: "Experience", href: "/experience" },
  { label: "CV", href: "/cv" },
] as const;
