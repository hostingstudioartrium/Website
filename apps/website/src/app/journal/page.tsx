import { pageMetadata } from "@/lib/seo";
import { PagePlaceholder } from "@/components/sections/PagePlaceholder";

// Temporary: the Journal design and content have not been provided yet.
export const metadata = pageMetadata({
  title: "Journal",
  description: "ARTRIUM journal: notes on design, space and experience.",
  path: "/journal/",
  index: false,
});

export default function JournalPage() {
  return (
    <PagePlaceholder
      eyebrow="Journal"
      title="Coming soon"
      description="Notes on our projects, process and ideas will appear here."
    />
  );
}
