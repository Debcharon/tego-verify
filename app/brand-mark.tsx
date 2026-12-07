import { useId } from "react";

export const bubblePath =
  "M24 14h16a10 10 0 0 1 10 10v10a10 10 0 0 1-10 10H29.5l-8.3 6.6c-.9.7-2.2.1-2.2-1.1v-6.8A10 10 0 0 1 14 34V24a10 10 0 0 1 10-10Z";
export const checkPath = "m24.5 29.5 5 5 10-10.5";

export default function BrandMark({ size = 32, className }: { size?: number; className?: string }) {
  const gradient = useId();
  return (
    <svg className={className} width={size} height={size} viewBox="0 0 64 64" aria-hidden="true" focusable="false">
      <defs>
        <linearGradient id={gradient} x1="6" y1="2" x2="58" y2="62" gradientUnits="userSpaceOnUse">
          <stop stopColor="#7477FF" />
          <stop offset="1" stopColor="#4338CA" />
        </linearGradient>
      </defs>
      <rect width="64" height="64" rx="16" fill={`url(#${gradient})`} />
      <path d={bubblePath} fill="#fff" />
      <path d={checkPath} fill="none" stroke="#4F46E5" strokeWidth="4.2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
