export function LogoMark({ className = "h-8 w-8" }: { className?: string }) {
  return (
    <svg viewBox="0 0 40 40" className={className} aria-hidden="true">
      <path d="M20 2.5 L35 8 V19 C35 28.5 28.5 34.8 20 37.5 C11.5 34.8 5 28.5 5 19 V8 Z" fill="#121a2e" />
      <path
        d="M20 9 C25 14 26 15 29 19.5 C26 24 25 25 20 30 C15 25 14 24 11 19.5 C14 15 15 14 20 9Z"
        fill="none"
        stroke="#e3ad45"
        strokeWidth="1.8"
        strokeLinejoin="round"
      />
      <circle cx="20" cy="19.5" r="2.6" fill="#e3ad45" />
      <circle cx="20" cy="12.8" r="1" fill="#e3ad45" />
      <circle cx="20" cy="26.2" r="1" fill="#e3ad45" />
      <circle cx="13.6" cy="19.5" r="1" fill="#e3ad45" />
      <circle cx="26.4" cy="19.5" r="1" fill="#e3ad45" />
    </svg>
  );
}

export function Wordmark() {
  return (
    <span className="flex items-center gap-2.5">
      <LogoMark />
      <span className="font-display text-[1.45rem] font-semibold leading-none tracking-tight">SecondLook</span>
    </span>
  );
}
