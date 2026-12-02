/*
 * Pill tag. The 1px transparent outline is invisible in the normal themes and
 * drawn by the system in forced-colours mode, where the fill disappears. An
 * outline takes no layout space, so the padding is the plain scale step.
 */
export default function Tag({ label }: { label: string }) {
  return (
    <span className="tag inline-flex items-center rounded-full outline outline-1 outline-transparent bg-accent-subtle px-3 py-1 text-tag text-on-accent-subtle">
      {label}
    </span>
  );
}
