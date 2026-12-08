import type { SectionData } from "@artrium/shared";
import { WcwFan, type FanItem } from "@/components/sections/WcwFan";

type Props = { content: SectionData<"wcw.hero"> };

export function WcwHero({ content }: Props) {
  const items: FanItem[] = Array.isArray(content.images)
    ? content.images.map((item) => ({ image: item.image, title: typeof item.title === "string" ? item.title : "" }))
    : [];

  // Keep at least four images on the stack, so it is always full.
  while (items.length < 4) items.push({ image: null, title: "" });

  return <WcwFan heading={content.heading} body={content.body} items={items} />;
}
