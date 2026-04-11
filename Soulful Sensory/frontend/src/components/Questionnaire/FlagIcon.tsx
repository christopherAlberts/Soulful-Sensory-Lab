/** Small flag icon for “revisit” / save-for-later actions (inline SVG, no extra deps). */
export function FlagIcon({ filled, className }: { filled?: boolean; className?: string }) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      width="1.2em"
      height="1.2em"
      aria-hidden
      focusable="false"
    >
      <path
        fill={filled ? 'currentColor' : 'none'}
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M5 22V3.5M5 4.2l3.1-.9c.8-.2 1.6-.1 2.3.2l2.8 1.2c.7.3 1.5.4 2.3.2L21 3v11l-5.5 1.6c-.8.2-1.6.1-2.3-.2l-2.8-1.2c-.7-.3-1.5-.4-2.3-.2L5 15.8"
      />
    </svg>
  );
}
