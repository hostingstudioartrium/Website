import { clsx } from "clsx";

type ImagePlaceholderProps = {
  label: string;
  /** Tailwind aspect ratio class, e.g. "aspect-[4/5]". */
  aspect?: string;
  tone?: "dark" | "light" | "warm";
  className?: string;
};

const tones = {
  dark: "bg-gradient-to-br from-neutral-800 to-neutral-950 text-neutral-400",
  light: "bg-gradient-to-br from-sand to-neutral-200 text-muted",
  warm: "bg-gradient-to-br from-amber-700/70 to-stone-900 text-amber-100/70",
};

// Replace with next/image and the real asset once Figma images are exported.
export function ImagePlaceholder({ label, aspect = "aspect-[4/3]", tone = "light", className }: ImagePlaceholderProps) {
  return (
    <div
      role="img"
      aria-label={`Image placeholder: ${label}`}
      className={clsx(
        "flex items-center justify-center overflow-hidden rounded-xl text-[0.65rem] tracking-[0.25em] uppercase",
        aspect,
        tones[tone],
        className,
      )}
    >
      {label}
    </div>
  );
}
