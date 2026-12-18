const PATHS = {
  home: "M3 11l9-8 9 8v9a1 1 0 0 1-1 1h-5v-6h-6v6H4a1 1 0 0 1-1-1z",
  report:
    "M7 3h10a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2zM9 8h6M9 12h6M9 16h4",
  tips: "M4 6l1.5 1.5L8 5M4 12l1.5 1.5L8 11M4 18l1.5 1.5L8 17M11 6h9M11 12h9M11 18h9",
  build: "M5 20V14M10 20V10M15 20V6M20 20V3",
  offers: "M20 12l-8 8-9-9V3h8zM7.5 9a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3z",
  bell: "M6 16v-5a6 6 0 0 1 12 0v5l2 2H4zM10 21h4",
  chevron: "M9 5l7 7-7 7",
  back: "M15 5l-7 7 7 7",
  rocket:
    "M14 4c2.5-1.2 5-1.2 6-1 .2 1 .2 3.5-1 6l-6 6-5-5zM15.5 7.2a1.3 1.3 0 1 0 0 2.6 1.3 1.3 0 0 0 0-2.6zM9 10H6l-3 3 4 1M14 15v3l-3 3-1-4M7.5 16.5C5.5 17 4.5 18.5 4 20c1.5-.5 3-1.5 3.5-3.5z",
  offline:
    "M2 8.5a15 15 0 0 1 20 0M5.5 12a10 10 0 0 1 13 0M9 15.5a5 5 0 0 1 6 0M12 19h.01M3 3l18 18",
  phone: "M8 2h8a2 2 0 0 1 2 2v16a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2zM11 18h2",
  solar:
    "M12 2v2M5 5l1.4 1.4M19 5l-1.4 1.4M2.5 11h2M19.5 11h2M8 11a4 4 0 0 1 8 0M4 15h16l-1.5 6h-13zM9 15l-.5 6M15 15l.5 6M4.7 18h14.6",
  car: "M3 16v-3l2.5-5h13L21 13v3a1 1 0 0 1-1 1h-1M5 17H4a1 1 0 0 1-1-1M9 17h6M5 12h14M7 15a2 2 0 1 0 0 4 2 2 0 0 0 0-4zM17 15a2 2 0 1 0 0 4 2 2 0 0 0 0-4z",
  building: "M4 21V8l8-5 8 5v13M3 21h18M9 21v-5h6v5M9 11h.01M15 11h.01",
  briefcase:
    "M4 7h16a1 1 0 0 1 1 1v11a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V8a1 1 0 0 1 1-1zM9 7V5a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2M3 13h18",
  calculator:
    "M7 2h10a2 2 0 0 1 2 2v16a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2zM8.5 6h7v3.5h-7zM9 14h.01M12 14h.01M15 14h.01M9 18h.01M12 18h.01M15 18h.01",
  wallet: "M19 8V6a1 1 0 0 0-1-1H5a2 2 0 0 0 0 4h15v10H5a2 2 0 0 1-2-2V7M16 14h.01",
  book: "M5 4.5A1.5 1.5 0 0 1 6.5 3H19v15H6.5A1.5 1.5 0 0 0 5 19.5zM5 19.5A1.5 1.5 0 0 0 6.5 21H19M9 7h6",
} as const;

export type IconName = keyof typeof PATHS;

export function Icon({
  name,
  size = 22,
  strokeWidth = 2.2,
  className,
}: {
  name: IconName;
  size?: number;
  strokeWidth?: number;
  className?: string;
}) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
    >
      <path d={PATHS[name]} />
    </svg>
  );
}
