type Props = {
  className?: string;
  /** Colour of the outline. */
  line: string;
  /** Background colour behind the arch: it hollows out each band so it reads as a double line, as in the design. */
  background: string;
  /** Close the arch with a base line (the "A different way" section) or let the legs run off the bottom (Vision). */
  base?: boolean;
};

// The brand arch from the logo, drawn as faint line art: three nested arches and a vertical line, each band an
// outlined double line. Scales to its box width.
export function ArchMotif({ className, line, background, base = false }: Props) {
  const bottom = base ? 410 : 460;
  const paths = [
    `M12 ${bottom} V200 A188 188 0 0 1 388 200 V${bottom}`,
    `M80 ${bottom} V205 A120 120 0 0 1 320 205 V${bottom}`,
    `M140 ${bottom} V210 A60 60 0 0 1 260 210 V${bottom}`,
    `M226 12 V${bottom}`,
    ...(base ? [`M6 ${bottom} H394`] : []),
  ];

  return (
    <svg viewBox={`0 0 400 ${base ? 422 : 460}`} fill="none" aria-hidden="true" className={className} preserveAspectRatio="xMidYMin meet">
      {paths.map((d) => (
        <path key={`o${d}`} d={d} stroke={line} strokeWidth={12} strokeLinejoin="round" />
      ))}
      {paths.map((d) => (
        <path key={`i${d}`} d={d} stroke={background} strokeWidth={8} strokeLinejoin="round" />
      ))}
    </svg>
  );
}
