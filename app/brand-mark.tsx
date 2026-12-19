// Keep the folded plane in sync with icon.svg for small browser tabs.
export default function BrandMark({ size = 36, square = false }: { size?: number; square?: boolean }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden="true" focusable="false">
      <defs>
        <linearGradient id="sky" x1="10%" y1="0%" x2="85%" y2="100%">
          <stop stopColor="#54CBFF" />
          <stop offset="1" stopColor="#1655ED" />
        </linearGradient>
      </defs>
      <rect width="64" height="64" rx={square ? 0 : 17} fill="url(#sky)" />
      <path d="M7 28 56 11 24 34Z" fill="#fff" />
      <path d="M24 34 56 11 30 38 26 51Z" fill="#94E0FF" />
      <path d="M26 51 30 38 38 44Z" fill="#519DFF" />
      <path d="M30 38 56 11 44 48Z" fill="#fff" />
    </svg>
  );
}
