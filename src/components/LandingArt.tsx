export function AnimatedHourglass({ className = "" }: { className?: string }) {
  return (
    <svg
      className={`lp-hg ${className}`}
      viewBox="0 0 24 32"
      aria-hidden="true"
      focusable="false"
    >
      <defs>
        {/* Clips trace the glass walls exactly, so the sand fills the bulbs edge to edge. */}
        <clipPath id="lp-hg-top-clip">
          <path d="M5.5 2.5 H18.5 V7.5 C18.5 11.5 13.5 13.8 12.6 16 H11.4 C10.5 13.8 5.5 11.5 5.5 7.5 Z" />
        </clipPath>
        <clipPath id="lp-hg-bottom-clip">
          <path d="M11.4 16 H12.6 C13.5 18.2 18.5 20.5 18.5 24.5 V29.5 H5.5 V24.5 C5.5 20.5 10.5 18.2 11.4 16 Z" />
        </clipPath>
      </defs>
      <g clipPath="url(#lp-hg-top-clip)">
        <rect className="lp-hg-sand-top" x="5.5" y="2.5" width="13" height="13.5" />
      </g>
      <g clipPath="url(#lp-hg-bottom-clip)">
        <path
          className="lp-hg-sand-bottom"
          d="M11.4 16 H12.6 C13.5 18.2 18.5 20.5 18.5 24.5 V29.5 H5.5 V24.5 C5.5 20.5 10.5 18.2 11.4 16 Z"
        />
      </g>
      <line className="lp-hg-stream" x1="12" y1="16" x2="12" y2="29.5" />
      <path
        className="lp-hg-glass"
        d="M5.5 2.5 V7.5 C5.5 11.5 10.5 13.8 11.4 16 C10.5 18.2 5.5 20.5 5.5 24.5 V29.5 M18.5 2.5 V7.5 C18.5 11.5 13.5 13.8 12.6 16 C13.5 18.2 18.5 20.5 18.5 24.5 V29.5"
      />
      <path className="lp-hg-caps" d="M3 2.5 H21 M3 29.5 H21" />
    </svg>
  );
}

function Daisy({ x, y, s }: { x: number; y: number; s: number }) {
  return (
    <g>
      <path
        d={`M${x} ${y + 3 * s} C ${x - 3} ${y + 22}, ${x + 4} ${y + 34}, ${x} 128`}
        stroke="#4f6a2a"
        strokeWidth={1.4}
        fill="none"
        strokeLinecap="round"
      />
      <g transform={`translate(${x} ${y}) scale(${s})`}>
        {Array.from({ length: 9 }, (_, i) => (
          <ellipse
            key={i}
            cx="0"
            cy="-5.2"
            rx="2.1"
            ry="4.6"
            fill="#f8d150"
            transform={`rotate(${i * 40})`}
          />
        ))}
        <circle r="2.8" fill="#8a4b1c" />
        <circle r="1.2" cx="-0.6" cy="-0.6" fill="#b8742f" />
      </g>
    </g>
  );
}

/* Default polaroid pictures. They are replaced by the user's saved memory photos once they exist. */
export function SunsetPhoto() {
  return (
    <svg
      className="lp-art"
      viewBox="0 0 120 120"
      preserveAspectRatio="xMidYMid slice"
      aria-hidden="true"
      focusable="false"
    >
      <defs>
        <linearGradient id="lp-sky-sunset" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#2b2358" />
          <stop offset="0.42" stopColor="#8d4a78" />
          <stop offset="0.7" stopColor="#e2785f" />
          <stop offset="0.9" stopColor="#f6b062" />
          <stop offset="1" stopColor="#ffd08a" />
        </linearGradient>
        <radialGradient id="lp-sun-glow" cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stopColor="#fff3c4" stopOpacity="0.95" />
          <stop offset="0.45" stopColor="#ffc86b" stopOpacity="0.5" />
          <stop offset="1" stopColor="#ff9a4a" stopOpacity="0" />
        </radialGradient>
      </defs>
      <rect width="120" height="120" fill="url(#lp-sky-sunset)" />
      <circle cx="20" cy="14" r="0.8" fill="#fff" opacity="0.8" />
      <circle cx="58" cy="8" r="0.6" fill="#fff" opacity="0.7" />
      <circle cx="96" cy="20" r="0.7" fill="#fff" opacity="0.7" />
      <circle cx="78" cy="90" r="30" fill="url(#lp-sun-glow)" />
      <circle cx="78" cy="92" r="8" fill="#fff0bf" />
      <ellipse cx="34" cy="66" rx="26" ry="3.4" fill="#f7a08a" opacity="0.5" />
      <ellipse cx="92" cy="58" rx="22" ry="3" fill="#f0907f" opacity="0.45" />
      <ellipse cx="60" cy="78" rx="34" ry="3" fill="#ffc58a" opacity="0.5" />
      <path d="M0 102 C20 96 42 100 62 102 S100 98 120 102 V120 H0 Z" fill="#2a1a2e" />
      <rect x="21.8" y="84" width="2.6" height="20" fill="#1d1222" />
      <circle cx="23" cy="80" r="11" fill="#1d1222" />
      <circle cx="15" cy="85" r="8" fill="#1d1222" />
      <circle cx="31" cy="86" r="8" fill="#1d1222" />
      <path d="M0 110 C30 104 70 108 120 106 V120 H0 Z" fill="#190f1e" />
    </svg>
  );
}

export function DaisyPhoto() {
  return (
    <svg
      className="lp-art"
      viewBox="0 0 120 120"
      preserveAspectRatio="xMidYMid slice"
      aria-hidden="true"
      focusable="false"
    >
      <defs>
        <linearGradient id="lp-sky-daisy" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#f4b98e" />
          <stop offset="0.55" stopColor="#f9d9ac" />
          <stop offset="1" stopColor="#fbe8c4" />
        </linearGradient>
        <linearGradient id="lp-field" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#a3a352" />
          <stop offset="1" stopColor="#3c5821" />
        </linearGradient>
      </defs>
      <rect width="120" height="120" fill="url(#lp-sky-daisy)" />
      <circle cx="28" cy="30" r="16" fill="#fff1cf" opacity="0.55" />
      <path d="M0 62 C20 52 44 60 64 54 S100 56 120 58 V120 H0 Z" fill="#b9a05a" opacity="0.7" />
      <path d="M0 70 C24 62 48 70 72 64 S104 66 120 68 V120 H0 Z" fill="url(#lp-field)" />
      <Daisy x={104} y={72} s={0.9} />
      <Daisy x={14} y={76} s={1.1} />
      <Daisy x={62} y={66} s={1.15} />
      <Daisy x={36} y={86} s={1.6} />
      <Daisy x={90} y={90} s={1.8} />
      <Daisy x={60} y={100} s={2.1} />
      <Daisy x={16} y={104} s={1.7} />
    </svg>
  );
}
