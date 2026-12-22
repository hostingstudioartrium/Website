type Props = { className?: string };

// The soft waves behind the gallery's first screen, drawn from the design (1765 x 843 px without the browser bar).
// They stretch to the box they are in. Decorative only.
export function HeroWaves({ className }: Props) {
  return (
    <svg viewBox="0 0 1765 843" preserveAspectRatio="none" aria-hidden="true" className={className}>
      <defs>
        <linearGradient id="hw-left" gradientUnits="userSpaceOnUse" x1="345" y1="0" x2="615" y2="0">
          <stop offset="0" stopColor="#f8e0d0" />
          <stop offset="0.35" stopColor="#f3d0b8" />
          <stop offset="1" stopColor="#f3d0b8" stopOpacity="0" />
        </linearGradient>
        <linearGradient id="hw-hill" x1="0" y1="0.8" x2="1" y2="0.2">
          <stop offset="0" stopColor="#dc8455" />
          <stop offset="0.45" stopColor="#f0bf9c" />
          <stop offset="1" stopColor="#fbeee2" />
        </linearGradient>
        <linearGradient id="hw-hill-back" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#f6d5bf" />
          <stop offset="1" stopColor="#fbf0e5" />
        </linearGradient>
        <linearGradient id="hw-ribbon" x1="1" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#fae6d8" />
          <stop offset="0.6" stopColor="#f5d3bd" />
          <stop offset="1" stopColor="#fbeee3" />
        </linearGradient>
        <linearGradient id="hw-right" gradientUnits="userSpaceOnUse" x1="1480" y1="200" x2="1440" y2="560">
          <stop offset="0" stopColor="#f7dfce" />
          <stop offset="1" stopColor="#f7dfce" stopOpacity="0" />
        </linearGradient>
      </defs>

      <rect width="1765" height="843" fill="#fbf2e8" />

      {/* Left: a round shape that comes out from behind the frame. */}
      <path d="M455 40 C375 75 338 130 345 185 C352 245 385 290 430 326 C490 372 560 392 640 396 L640 40 Z" fill="url(#hw-left)" />
      <path d="M455 40 C375 75 338 130 345 185 C352 245 385 290 430 326" fill="none" stroke="#e9b594" strokeWidth="1.2" vectorEffect="non-scaling-stroke" />

      {/* Bottom left: a pale hill behind a warm one, and a cream one in front on the right. */}
      <path d="M0 752 C90 690 180 660 268 663 C350 667 420 700 520 770 L520 843 L0 843 Z" fill="url(#hw-hill-back)" />
      <path d="M0 834 C60 750 150 691 275 691 C360 691 420 715 480 750 L480 843 L0 843 Z" fill="url(#hw-hill)" />
      <path d="M0 834 C60 750 150 691 275 691 C360 691 420 715 480 750" fill="none" stroke="#fff6ee" strokeOpacity="0.8" strokeWidth="1.5" vectorEffect="non-scaling-stroke" />
      <path d="M285 843 C330 780 400 740 520 722 L640 843 Z" fill="#fbf2e8" />

      {/* Right: a wide pale field, and a ribbon that comes down from the top corner. */}
      <path d="M1765 160 C1610 190 1470 270 1405 380 C1375 432 1362 510 1372 600 L1300 600 L1300 262 C1400 250 1440 240 1480 226 C1590 190 1680 120 1765 60 Z" fill="url(#hw-right)" />
      <path d="M1660 0 C1640 90 1585 165 1480 226 C1600 190 1700 115 1765 25 L1765 0 Z" fill="url(#hw-ribbon)" />
      <path d="M1660 0 C1640 90 1585 165 1480 226 C1430 252 1390 266 1330 280" fill="none" stroke="#efc3a7" strokeOpacity="0.7" strokeWidth="1.2" vectorEffect="non-scaling-stroke" />
    </svg>
  );
}
