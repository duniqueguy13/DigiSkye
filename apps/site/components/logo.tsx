type LogoProps = {
  className?: string;
  markOnly?: boolean;
};

export function LogoMark({ className = "h-9 w-9" }: { className?: string }) {
  return (
    <svg
      className={className}
      viewBox="0 0 64 64"
      fill="none"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="digiskye-mark" x1="8" y1="6" x2="58" y2="60" gradientUnits="userSpaceOnUse">
          <stop stopColor="#E9D5FF" />
          <stop offset="0.45" stopColor="#A855F7" />
          <stop offset="1" stopColor="#6D28D9" />
        </linearGradient>
      </defs>
      <path
        d="M32 4.5 56.5 18.2v27.6L32 59.5 7.5 45.8V18.2L32 4.5Z"
        stroke="url(#digiskye-mark)"
        strokeWidth="2.2"
      />
      <path d="M18 28.5c4.8-7.2 23.2-7.2 28 0" stroke="#E9D5FF" strokeWidth="1.8" strokeLinecap="round" />
      <path d="M21.5 33.2c3.6-5.1 17.4-5.1 21 0" stroke="#C4B5FD" strokeWidth="1.8" strokeLinecap="round" />
      <path d="M25 37.8c2.4-3.2 11.6-3.2 14 0" stroke="#A855F7" strokeWidth="1.8" strokeLinecap="round" />
      <path d="M32 22.2v19.6" stroke="#F5F3FF" strokeWidth="1.6" strokeLinecap="round" />
      <circle cx="32" cy="44.6" r="2.3" fill="#F5F3FF" />
      <circle cx="22.4" cy="24.2" r="1.15" fill="#E9D5FF" />
      <circle cx="41.6" cy="24.2" r="1.15" fill="#E9D5FF" />
    </svg>
  );
}

export function Logo({ className = "", markOnly = false }: LogoProps) {
  return (
    <span className={`inline-flex items-center gap-2.5 ${className}`}>
      <LogoMark />
      {markOnly ? null : (
        <span className="font-display text-[1.15rem] font-semibold tracking-[-0.04em]">
          DigiSkye
        </span>
      )}
    </span>
  );
}
