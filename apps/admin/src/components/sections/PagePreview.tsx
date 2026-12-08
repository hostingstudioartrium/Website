import { sectionDefinitions, type SectionKey } from "@artrium/shared";
import { cn } from "@/lib/utils";

interface PagePreviewProps {
  pageLabel: string;
  keys: SectionKey[];
  highlighted: SectionKey | null;
  onHover: (key: SectionKey | null) => void;
  onSelect: (key: SectionKey) => void;
}

// A schematic of the public page: one block per section, top to bottom, in the order the website shows them. It is not
// a rendering of the site; it shows where each section sits, and which ones carry images or videos.
export function PagePreview({ pageLabel, keys, highlighted, onHover, onSelect }: PagePreviewProps) {
  return (
    <aside aria-label="Page preview" className="lg:sticky lg:top-6">
      <p className="mb-2 text-xs font-medium uppercase tracking-wide text-muted-foreground">Preview · {pageLabel}</p>
      <div className="overflow-hidden rounded-lg border bg-background shadow-sm">
        <div className="flex h-7 items-center gap-1.5 border-b bg-muted px-3" aria-hidden="true">
          <span className="h-2 w-2 rounded-full bg-border" />
          <span className="h-2 w-2 rounded-full bg-border" />
          <span className="h-2 w-2 rounded-full bg-border" />
          <span className="ml-2 h-2 w-16 rounded bg-border" />
        </div>
        <div className="space-y-1.5 p-2">
          {keys.map((key, index) => {
            const definition = sectionDefinitions[key];
            const media = Object.values(definition.fields).filter(
              (field) => field.kind === "image" || field.kind === "video",
            ).length;
            // A list whose items carry images (such as a carousel) is shown as a media list.
            const mediaList = Object.values(definition.fields).some(
              (field) =>
                field.kind === "list" &&
                Object.values(field.fields as Record<string, { kind: string }>).some(
                  (item) => item.kind === "image" || item.kind === "video",
                ),
            );
            const active = key === highlighted;
            return (
              <button
                type="button"
                key={key}
                onMouseEnter={() => onHover(key)}
                onMouseLeave={() => onHover(null)}
                onFocus={() => onHover(key)}
                onBlur={() => onHover(null)}
                onClick={() => onSelect(key)}
                aria-label={`Edit ${definition.label}`}
                className={cn(
                  "flex w-full flex-col justify-between rounded border px-2 py-1.5 text-left transition-colors",
                  index === 0 ? "h-20" : "h-12",
                  active ? "border-foreground bg-muted ring-2 ring-foreground/20" : "border-border bg-background hover:bg-muted/60",
                )}
              >
                <span className="truncate text-[11px] font-medium text-foreground">{definition.label}</span>
                <span className="flex items-center gap-1 text-[10px] text-muted-foreground">
                  {mediaList ? "image list" : media > 0 ? `${media} ${media === 1 ? "media slot" : "media slots"}` : "text only"}
                </span>
              </button>
            );
          })}
          <div className="flex h-6 items-center justify-center rounded border border-dashed border-border text-[10px] text-muted-foreground">
            Footer (shared on every page)
          </div>
        </div>
      </div>
      <p className="mt-2 text-[11px] text-muted-foreground">Hover a section to find it here. Click a block to edit it.</p>
    </aside>
  );
}


