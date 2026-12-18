// Draws a coffee bag in the product's own colours, with its name and roast level.
// Everything is an SVG shape, so it stays sharp at any size and needs no image files.
const CRIMP_LINES = Array.from({ length: 11 }, (_, index) => 20 + index * 8);
const ROAST_DOTS = [0, 1, 2, 3, 4];

export function CoffeeBag({ color, ink, nameEn, nameZh, roastLevel, size = 'large' }) {
  return (
    <svg
      className={`coffee-bag coffee-bag--${size}`}
      viewBox="0 0 120 160"
      role="img"
      aria-label={`${nameEn} coffee bag`}
    >
      {/* Bag body: a little wider at the bottom, with rounded lower corners */}
      <path d="M14 26 H106 L112 150 Q112 156 106 156 H14 Q8 156 8 150 Z" fill={color} />

      {/* Folded, crimped top */}
      <rect x="14" y="8" width="92" height="20" rx="3" fill={color} />
      {CRIMP_LINES.map((x) => (
        <line key={x} x1={x} y1="11" x2={x} y2="25" stroke={ink} strokeOpacity="0.18" strokeWidth="1.5" />
      ))}
      <path d="M14 28 H106" stroke={ink} strokeOpacity="0.25" strokeWidth="2" />

      {/* One-way valve */}
      <circle cx="60" cy="47" r="5" fill="none" stroke={ink} strokeOpacity="0.45" strokeWidth="1.5" />

      {/* Label */}
      <rect x="22" y="64" width="76" height="66" rx="4" fill={ink} fillOpacity="0.08" stroke={ink} strokeOpacity="0.35" />
      <text x="60" y="88" textAnchor="middle" fill={ink} fontSize="16" fontWeight="700" fontFamily="serif">
        {nameZh}
      </text>
      <text x="60" y="103" textAnchor="middle" fill={ink} fontSize="6.5" letterSpacing="1">
        {nameEn.toUpperCase()}
      </text>
      {ROAST_DOTS.map((index) => (
        <circle
          key={index}
          cx={44 + index * 8}
          cy="117"
          r="2.6"
          fill={ink}
          fillOpacity={index < roastLevel ? 0.9 : 0.2}
        />
      ))}

      <text x="60" y="146" textAnchor="middle" fill={ink} fillOpacity="0.7" fontSize="6" letterSpacing="2">
        SLOW EMBER
      </text>
    </svg>
  );
}
