/** The StudyChalk mark: a check drawn on a slate, its long arm a stick of chalk. Also in src/app/icon.svg. */
export function LogoMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
      <rect width="64" height="64" rx="15" className="fill-[#1d1d1f] dark:fill-[#3a3a3c]" />
      <path d="M13.5 32.5 25.5 45.5" stroke="#2997ff" strokeWidth="7.5" strokeLinecap="round" />
      <g transform="translate(27 48.5) rotate(38)">
        <path d="M-5.2-4.6Q-5-2-2.6-1.4L3.6.6Q5.8 1 5.9-1.6L6.6-38H-6.6Z" fill="#fff" />
        <ellipse cy="-38" rx="6.6" ry="3" fill="#c7c7cc" />
      </g>
    </svg>
  );
}
