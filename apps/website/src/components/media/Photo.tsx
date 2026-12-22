import type { ComponentProps } from "react";
import { PHONE_QUERY, phonePhoto } from "@/lib/media";

type PhotoProps = Omit<ComponentProps<"img">, "src" | "alt"> & {
  src: string;
  alt: string;
  /** Fills the whole screen: phones get the big copy too, because a wide photo is enlarged a lot to fill a tall screen. */
  full?: boolean;
};

/**
 * An <img> for uploaded photos: phones download a smaller copy, every other screen the normal one. The browser picks
 * before it downloads, so only one of them is ever fetched.
 * The <picture> around it is display: contents, so for the layout it is as if only the <img> were there.
 */
export function Photo({ src, alt, full = false, ...props }: PhotoProps) {
  const small = full ? src : phonePhoto(src);
  return (
    <picture className="contents">
      {small !== src && <source media={PHONE_QUERY} srcSet={small} />}
      <img {...props} src={src} alt={alt} />
    </picture>
  );
}
