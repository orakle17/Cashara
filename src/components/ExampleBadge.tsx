/** Marks anything that isn't real (docs/SPEC.md, principle 7). */
export function ExampleBadge({ children = "Example" }: { children?: React.ReactNode }) {
  return (
    <span className="inline-flex items-center rounded-lg bg-violet px-2.5 py-1 text-xs font-extrabold text-white">
      {children}
    </span>
  );
}
