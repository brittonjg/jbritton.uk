interface ResumeSectionProps {
  title: string;
  children: React.ReactNode;
}

export default function ResumeSection({ title, children }: ResumeSectionProps) {
  return (
    <section className="resume-section mt-10">
      <h2 className="border-b border-border pb-2 text-heading-3 text-text-primary">
        {title}
      </h2>
      {/* In print, each item in a list child (a role, a degree) stays on one page */}
      <div className="resume-section-body mt-4">{children}</div>
    </section>
  );
}
