import LiveDuration from "./LiveDuration";

interface DurationProps {
  startDate: string;
  endDate?: string;
  /** Duration calculated at build time. */
  initial: string;
}

/**
 * Role length. A role with an end date has a fixed length, so it is plain text
 * in the HTML and ships no client JS. A "Present" role is recalculated in the
 * browser (LiveDuration), because the static export would otherwise freeze the
 * duration at the last build date.
 */
export default function Duration({ startDate, endDate, initial }: DurationProps) {
  if (endDate) return <>{initial}</>;
  return <LiveDuration startDate={startDate} initial={initial} />;
}
