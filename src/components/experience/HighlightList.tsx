import Bullets from "./Bullets";
import HighlightDisclosure from "./HighlightDisclosure";

interface HighlightListProps {
  highlights: string[];
  /** How many bullets to show before the "Show more" toggle. */
  visibleCount?: number;
  /** Names the toggle for screen readers ("Show more for <role> at <company>"). */
  roleLabel: string;
}

/*
 * Role highlights. When every bullet fits, this is a plain list in the HTML
 * and ships no client JS. When some are over `visibleCount`, they go behind a
 * "Show more" disclosure (HighlightDisclosure).
 */
export default function HighlightList({ highlights, visibleCount = 3, roleLabel }: HighlightListProps) {
  if (highlights.length <= visibleCount) {
    return (
      <div className="mt-3">
        <Bullets items={highlights} />
      </div>
    );
  }

  return <HighlightDisclosure highlights={highlights} visibleCount={visibleCount} roleLabel={roleLabel} />;
}
