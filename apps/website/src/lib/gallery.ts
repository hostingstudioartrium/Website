import { defaultSectionData, starterPhotoKeys, type SectionData } from "@artrium/shared";
import { mediaUrl } from "@/lib/media";

export type GalleryPhoto = {
  name: string;
  /** Wide photo for computers. */
  wide: string;
  /** Upright photo for phones, or null to use the wide one. */
  phone: string | null;
  thumb: string;
  /** A stand on plain cream that ships with the site: the frame's waves may show through its background. */
  cutout: boolean;
};

type GalleryItem = SectionData<"hwc.hero">["gallery"][number];

const isStarter = (key: string | null) => key !== null && starterPhotoKeys.has(key);

/** Starter photos are part of the website itself (public/gallery-photos); uploaded ones come from the media store. */
export const photoUrl = (key: string | null) => (isStarter(key) ? `/gallery-photos/${key}` : mediaUrl(key));

function toPhoto({ name, image, phoneImage }: GalleryItem): GalleryPhoto | null {
  const wide = photoUrl(image);
  if (!wide) return null; // no photo: leave the stand out

  // A new photo with the old starter phone photo still set would show two different stands: use the new one everywhere.
  const phone = isStarter(phoneImage) && !isStarter(image) ? null : photoUrl(phoneImage);
  return { name, wide, phone, thumb: isStarter(image) ? wide.replace(".webp", "-thumb.webp") : wide, cutout: isStarter(image) };
}

/** The gallery from the CMS. `items` is missing when the API is older than this website, for a moment after a deploy. */
export function galleryPhotos(items: GalleryItem[] | undefined): GalleryPhoto[] {
  const list = items ?? (defaultSectionData("hwc.hero") as SectionData<"hwc.hero">).gallery;
  return list.map(toPhoto).filter((photo) => photo !== null);
}
