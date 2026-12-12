export function Logo({ size = 30 }: { size?: number }) {
  return (
    <span className="inline-flex items-center gap-2">
      <svg width={size} height={size} viewBox="0 0 30 30" aria-hidden="true">
        <rect width="30" height="30" rx="9" fill="#0e0f13" />
        <rect x="7" y="16" width="4" height="7" rx="2" fill="#16d17a" />
        <rect x="13" y="12" width="4" height="11" rx="2" fill="#16d17a" />
        <rect x="19" y="7" width="4" height="16" rx="2" fill="#16d17a" />
      </svg>
      <span className="text-[22px] font-extrabold tracking-[-0.5px]">cashara</span>
    </span>
  );
}
