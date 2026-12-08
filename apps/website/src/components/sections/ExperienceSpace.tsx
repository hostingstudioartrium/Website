import { defaultSectionData, type SectionData } from "@artrium/shared";
import { ExperienceStack, type StackItem } from "@/components/sections/ExperienceStack";

type Props = { content: SectionData<"home.experience"> };

// Default title, caption and details for each image position, used when a saved image has none yet.
const defaultTexts = (Array.isArray(defaultSectionData("home.experience").images)
  ? (defaultSectionData("home.experience").images as { title?: unknown; caption?: unknown; details?: unknown }[])
  : []);

function textOr(value: unknown, fallback: unknown): string {
  return typeof value === "string" && value.trim() ? value : String(fallback ?? "");
}

export function ExperienceSpace({ content }: Props) {
  const items: StackItem[] = Array.isArray(content.images)
    ? content.images.map((item, index) => {
        const fallback = defaultTexts[index];
        return {
          image: item.image,
          title: textOr(item.title, fallback?.title),
          caption: textOr(item.caption, fallback?.caption),
          details: textOr(item.details, fallback?.details),
        };
      })
    : [];

  return <ExperienceStack heading={content.heading} pill={content.pill} body={content.body} items={items} />;
}
