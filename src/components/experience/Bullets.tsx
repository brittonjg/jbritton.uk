export default function Bullets({ items }: { items: string[] }) {
  return (
    <ul className="flex flex-col gap-1 text-small text-text-secondary">
      {items.map((h) => (
        <li key={h} className="flex items-start gap-2">
          <span aria-hidden="true" className="mt-2 size-1 shrink-0 rounded-full bg-accent-decor" />
          {h}
        </li>
      ))}
    </ul>
  );
}
