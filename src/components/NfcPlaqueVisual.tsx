import plaqueFront from "@/assets/nfc-plaque-front.jpg";

/**
 * The NFC + QR plaque. The product photo shows the French print, so the
 * English site shows a drawn English version of the same plaque instead.
 */
export function NfcPlaqueVisual({ en, alt, className = "w-full h-full object-contain" }: { en: boolean; alt: string; className?: string }) {
  if (!en) return <img src={plaqueFront} alt={alt} className={className} />;

  const star = "M0-11 3.2-3.5 11-3.4 4.9 1.6 6.8 9.4 0 4.9-6.8 9.4-4.9 1.6-11-3.4-3.2-3.5Z";
  // A simple QR-like pattern (decorative, not scannable).
  const cells = "1110111,1010101,1110111,0001000,1011101,0100010,1110111".split(",");

  return (
    <svg viewBox="0 0 400 400" role="img" aria-label={alt} className={className}>
      <defs>
        <linearGradient id="plaque-bg" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#f4f6fa" />
          <stop offset="1" stopColor="#dfe4ec" />
        </linearGradient>
        <linearGradient id="plaque-blue" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#3b7be0" />
          <stop offset="1" stopColor="#2a62c9" />
        </linearGradient>
        <clipPath id="plaque-clip"><rect x="92" y="60" width="216" height="268" rx="14" /></clipPath>
      </defs>
      <rect width="400" height="400" fill="url(#plaque-bg)" />
      <ellipse cx="204" cy="342" rx="118" ry="12" fill="#000" opacity=".13" />
      <g transform="rotate(-3 200 194)">
        <rect x="96" y="64" width="216" height="268" rx="14" fill="#aeb7c6" />
        <g clipPath="url(#plaque-clip)">
          <rect x="92" y="60" width="216" height="268" fill="#fff" />
          <rect x="92" y="60" width="216" height="164" fill="url(#plaque-blue)" />
        </g>
        <text x="200" y="112" textAnchor="middle" fontFamily="Arial, Helvetica, sans-serif" fontSize="46" fontWeight="700" fill="#fff">G</text>
        <text x="200" y="138" textAnchor="middle" fontFamily="Arial, Helvetica, sans-serif" fontSize="15" fill="#fff">Review us on</text>
        <text x="200" y="176" textAnchor="middle" fontFamily="Arial, Helvetica, sans-serif" fontSize="38" fill="#fff">Google</text>
        {[0, 1, 2, 3, 4].map((i) => <path key={i} d={star} transform={`translate(${152 + i * 24} 200)`} fill="#fbbc04" />)}

        <circle cx="146" cy="268" r="24" fill="none" stroke="#2a62c9" strokeWidth="2.5" />
        <rect x="138" y="254" width="16" height="28" rx="3" fill="none" stroke="#2a62c9" strokeWidth="2" />
        <path d="M158 262a9 9 0 0 1 0 12M162 258a15 15 0 0 1 0 20" fill="none" stroke="#2a62c9" strokeWidth="2" strokeLinecap="round" />
        <text x="146" y="306" textAnchor="middle" fontFamily="Arial, Helvetica, sans-serif" fontSize="9.5" fill="#1f2937">Tap your phone</text>

        <text x="200" y="272" textAnchor="middle" fontFamily="Arial, Helvetica, sans-serif" fontSize="12" fontWeight="700" fill="#2a62c9">or</text>

        <g transform="translate(231 245)" fill="#111827">
          {cells.flatMap((row, y) => [...row].map((cell, x) => cell === "1" ? <rect key={`${x}-${y}`} x={x * 6.4} y={y * 6.4} width="6.4" height="6.4" /> : null))}
        </g>
        <text x="253" y="306" textAnchor="middle" fontFamily="Arial, Helvetica, sans-serif" fontSize="9.5" fill="#1f2937">Scan the QR code</text>
      </g>
    </svg>
  );
}
