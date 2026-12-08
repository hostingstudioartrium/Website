import { clsx } from "clsx";
import { ImagePlaceholder } from "@/components/media/ImagePlaceholder";
import { mediaUrl } from "@/lib/media";

type MediaFrameProps = {
  /** Image key from the CMS, or null. */
  image?: string | null;
  /** Video key from the CMS. Plays muted and looping instead of the image when set. */
  video?: string | null;
  /** Alt text, and the placeholder label when no media is set. */
  label: string;
  /** Size and shape of the frame, e.g. "aspect-[4/3]" or "h-full w-full". */
  className?: string;
  tone?: "dark" | "light" | "warm";
};

/** Shows a CMS image or video, or a placeholder when none has been uploaded. */
export function MediaFrame({ image, video, label, className, tone = "light" }: MediaFrameProps) {
  const videoSrc = mediaUrl(video);
  const imageSrc = mediaUrl(image);

  return (
    <div className={clsx("relative overflow-hidden", className)}>
      {videoSrc ? (
        <video
          src={videoSrc}
          aria-label={label}
          autoPlay
          muted
          loop
          playsInline
          className="absolute inset-0 h-full w-full object-cover"
        />
      ) : imageSrc ? (
        // Images come from the CMS API at build time, so the static export serves them directly.
        // eslint-disable-next-line @next/next/no-img-element
        <img src={imageSrc} alt={label} className="absolute inset-0 h-full w-full object-cover" />
      ) : (
        <ImagePlaceholder label={label} aspect="h-full w-full" tone={tone} className="rounded-none" />
      )}
    </div>
  );
}
