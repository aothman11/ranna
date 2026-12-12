/** Decorative SVGs. All animation is CSS (disabled under prefers-reduced-motion). */
export function Cup({ className = "size-28" }: { className?: string }) {
  return (
    <svg viewBox="0 0 120 120" className={className} aria-hidden="true">
      <g className="steam" fill="none" stroke="var(--accent)" strokeWidth="4" strokeLinecap="round">
        <path className="steam-1" d="M44 40c-6-7 6-12 0-20" /><path className="steam-2" d="M60 40c-6-7 6-12 0-20" /><path className="steam-3" d="M76 40c-6-7 6-12 0-20" />
      </g>
      <path d="M26 50h62v22a24 24 0 0 1-24 24H50A24 24 0 0 1 26 72z" fill="var(--accent)" />
      <path d="M88 56h6a12 12 0 0 1 0 24h-8" fill="none" stroke="var(--accent)" strokeWidth="7" strokeLinecap="round" />
      <ellipse cx="57" cy="50" rx="31" ry="5" fill="var(--bg)" opacity=".35" />
      <rect x="20" y="102" width="74" height="6" rx="3" fill="var(--accent)" opacity=".35" />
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
