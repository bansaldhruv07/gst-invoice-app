// The MunimBook mark: a bookmarked M on navy
export function Logo({ className = "w-8 h-8" }) {
  return (
    <svg viewBox="0 0 96 96" className={className} aria-hidden="true">
      <rect width="96" height="96" rx="24" fill="#1C2763" />
      <g transform="translate(0 -3)">
        <path d="M42 53H54V84L48 77L42 84Z" fill="#F4A62A" />
        <path d="M25 72V26L48 52L71 26V72" fill="none" stroke="#FFF6E3" strokeWidth="9.5" strokeLinecap="round" strokeLinejoin="round" />
      </g>
    </svg>
  );
}

// The name: "Munim" in navy, "Book" in amber. `light` is for dark backgrounds.
export const BRAND = "MunimBook";
export function Wordmark({ className = "text-lg", light = false }) {
  return (
    <span className={`font-bold tracking-tight ${className}`}>
      <span className={light ? "text-[#FFF6E3]" : "text-[#1C2763]"}>Munim</span>
      <span className={light ? "text-[#F4A62A]" : "text-[#B8560B]"}>Book</span>
    </span>
  );
}

// The assistant's mark: a four-point spark
export function Spark({ className = "w-4 h-4" }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="currentColor" aria-hidden="true">
      <path d="M10 3c.7 4.600 2.400 6.300 7 7-4.600.7-6.300 2.400-7 7-.7-4.600-2.400-6.300-7-7 4.600-.7 6.300-2.400 7-7Z" />
      <path d="M18.500 14c.3 2.200 1.100 3 3.300 3.300-2.200.3-3 1.100-3.300 3.300-.3-2.200-1.100-3-3.300-3.300 2.200-.3 3-1.100 3.300-3.300Z" />
    </svg>
  );
}
