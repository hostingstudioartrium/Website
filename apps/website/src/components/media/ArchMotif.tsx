type Props = {
  className?: string;
  /** Colour of the lines. */
  line: string;
};

// The arch of the ARTRIUM logo (public/brand/artrium-logo.png), traced from the file: a half outer arch that stops at a
// vertical line, which drops through the middle arches and ends in a small hook, all standing on one ground line.
// Used as large, faint line art behind sections, with thinner lines than the small logo. Scales to its box width.
export function ArchMotif({ className, line }: Props) {
  return (
    <svg viewBox="0 0 304 329" fill="none" stroke={line} strokeWidth={3.5} aria-hidden="true" className={className} preserveAspectRatio="xMidYMin meet">
      {/* One path, so lines that cross do not add up to a darker spot when the colour is see-through. */}
      <path
        d={[
          "M7.5 325 V179 A173.5 172 0 0 1 181 7.5 V151 H177 A20 20 0 0 0 157 171 V325", // half outer arch, line and hook
          "M53.5 325 V177.5 A127.5 123.5 0 0 1 181 54 A119 123.5 0 0 1 300 177.5 V325", // middle arch
          "M106 325 V172.5 A75 69.5 0 0 1 181 103 A65 69.5 0 0 1 246 172.5 V325", // inner arch
          "M4 325 H303.5", // ground
        ].join(" ")}
      />
    </svg>
  );
}
