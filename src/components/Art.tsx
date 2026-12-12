/** Decorative SVGs. All animation is CSS (disabled under prefers-reduced-motion). */
export function Mark({ className = "size-10" }: { className?: string }) {
  // Sadu lozenge holding a bell: the app's mark.
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
      <path d="M32 2L62 32L32 62L2 32Z" fill="#f2a900" />
      <path d="M32 9L55 32L32 55L9 32Z" fill="none" stroke="#c8372d" strokeWidth="3" />
      <g fill="#12112f"><path d="M32 18c-6 0-10 4.5-10 10.5V35l-3 4.5h26L42 35v-6.5C42 22.500 38 18 32 18z" /><path d="M28 42a4 4 0 0 0 8 0z" /></g>
    </svg>
  );
}
export function Cup({ className = "size-28" }: { className?: string }) {
  return (
    <svg viewBox="0 0 120 120" className={className} aria-hidden="true">
      <g fill="none" stroke="currentColor" strokeWidth="4" strokeLinecap="round" opacity=".8">
        <path className="steam-1" d="M44 40c-6-7 6-12 0-20" /><path className="steam-2" d="M60 40c-6-7 6-12 0-20" /><path className="steam-3" d="M76 40c-6-7 6-12 0-20" />
      </g>
      <path d="M26 50h62v22a24 24 0 0 1-24 24H50A24 24 0 0 1 26 72z" fill="currentColor" />
      <path d="M88 56h6a12 12 0 0 1 0 24h-8" fill="none" stroke="currentColor" strokeWidth="7" strokeLinecap="round" />
      <rect x="20" y="102" width="74" height="6" rx="3" fill="currentColor" opacity=".35" />
    </svg>
  );
}
export function Bell({ className = "size-24" }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" className={`${className} bell`} aria-hidden="true">
      <path d="M32 8c-9 0-16 7-16 16v10l-5 8h42l-5-8V24c0-9-7-16-16-16z" fill="currentColor" />
      <path d="M26 46a6 6 0 0 0 12 0z" fill="currentColor" />
      <circle cx="32" cy="6" r="3" fill="currentColor" />
    </svg>
  );
}
