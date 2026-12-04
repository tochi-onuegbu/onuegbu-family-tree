// Line motifs drawn in the spirit of uli: fine strokes, spirals, crescents,
// dots and zigzags. These are original placeholders; the plan is to replace
// them with motifs drawn or approved by an Igbo artist in the family's circle.

export function UliBand({ onDark = false }: { onDark?: boolean }) {
  const id = onDark ? "uli-dark" : "uli-light";
  return (
    <svg className={`uli-band${onDark ? " on-dark" : ""}`} aria-hidden="true" preserveAspectRatio="none">
      <defs>
        <pattern id={id} width="96" height="28" patternUnits="userSpaceOnUse">
          <g fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round">
            <path d="M4 14 Q12 2 20 14 T36 14" />
            <path d="M44 14 m-7 0 a7 7 0 1 0 14 0 a4.5 4.5 0 1 0 -9 0 a2 2 0 1 0 4 0" />
            <path d="M58 22 L64 6 L70 22 L76 6 L82 22" />
            <path d="M88 8 a6 6 0 0 1 0 12" />
          </g>
          <g fill="currentColor">
            <circle cx="20" cy="22" r="1.4" />
            <circle cx="28" cy="6" r="1.4" />
            <circle cx="92" cy="14" r="1.4" />
          </g>
        </pattern>
      </defs>
      <rect width="100%" height="100%" fill={`url(#${id})`} />
    </svg>
  );
}

export function UliMotif({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 200 200" aria-hidden="true">
      <g fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round">
        <circle cx="100" cy="100" r="88" />
        <circle cx="100" cy="100" r="70" strokeDasharray="2 6" />
        <path d="M100 100 m-40 0 a40 40 0 1 0 80 0 a28 28 0 1 0 -56 0 a16 16 0 1 0 32 0 a6 6 0 1 0 -12 0" />
        <path d="M100 12 Q120 40 100 60 Q80 40 100 12" />
        <path d="M100 188 Q120 160 100 140 Q80 160 100 188" />
        <path d="M12 100 Q40 80 60 100 Q40 120 12 100" />
        <path d="M188 100 Q160 80 140 100 Q160 120 188 100" />
      </g>
    </svg>
  );
}
