import { clsx } from "clsx";
import { Photo } from "@/components/media/Photo";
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
  /** On phones, show the still image instead of the video when both are set (videos can lag on weaker phones). */
  preferImageOnPhones?: boolean;
  /** The frame fills the whole screen, so phones need the big copy of the photo. */
  full?: boolean;
};

/** Shows a CMS image or video, or a placeholder when none has been uploaded. */
export function MediaFrame({ image, video, label, className, tone = "light", preferImageOnPhones = false, full = false }: MediaFrameProps) {
  const videoSrc = mediaUrl(video);
  const imageSrc = mediaUrl(image);

  // The image is shown when there is no video, or on phones when the frame prefers the still image.
  const showImage = Boolean(imageSrc) && (!videoSrc || preferImageOnPhones);

  return (
    <div className={clsx("relative overflow-hidden", className)}>
      {videoSrc && (
        <video
          src={videoSrc}
          aria-label={label}
          autoPlay
          muted
          loop
          playsInline
          className={clsx("absolute inset-0 h-full w-full object-cover", preferImageOnPhones && imageSrc && "hidden lg:block")}
        />
      )}
      {showImage && imageSrc && (
        // Images come from the CMS API at build time, so the static export serves them directly.
        <Photo
          src={imageSrc}
          full={full}
          alt={label}
          className={clsx("absolute inset-0 h-full w-full object-cover", preferImageOnPhones && videoSrc && "lg:hidden")}
        />
      )}
      {!videoSrc && !imageSrc && <ImagePlaceholder label={label} aspect="h-full w-full" tone={tone} className="rounded-none" />}
    </div>
  );
}
