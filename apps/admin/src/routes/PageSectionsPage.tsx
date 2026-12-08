import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router";
import { isPageId, pageInfo, sectionDefinitions, sectionKeysForPage, type AdminSection, type SectionKey } from "@artrium/shared";
import { PagePreview } from "@/components/sections/PagePreview";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardTitle } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import { listSections } from "@/services/admin-api";

// Lists the editable sections of one page, with a schematic preview of where each one sits on the website.
export function PageSectionsPage() {
  const { page } = useParams();
  const navigate = useNavigate();
  const [sections, setSections] = useState<AdminSection[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  // The section under the pointer (or keyboard focus), shown in the preview and on its card.
  const [hovered, setHovered] = useState<SectionKey | null>(null);

  useEffect(() => {
    listSections()
      .then(setSections)
      .catch((loadError: unknown) => setError(loadError instanceof Error ? loadError.message : "Could not load sections."));
  }, []);

  if (!isPageId(page)) {
    return <p className="text-sm text-destructive">Unknown page.</p>;
  }

  const keys: SectionKey[] = sectionKeysForPage(page);
  const byKey = new Map((sections ?? []).map((section) => [section.key, section]));

  return (
    <div className="grid max-w-6xl gap-10 lg:grid-cols-[minmax(0,1fr)_280px]">
    <div className="min-w-0">
      <Link to="/pages" className="text-sm text-muted-foreground hover:text-foreground">
        ← All pages
      </Link>
      <div className="mt-3 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold">{pageInfo[page].label}</h1>
          <p className="mt-1 text-sm text-muted-foreground">Choose a section to edit its text, images and videos.</p>
        </div>
        <a
          href={`${import.meta.env.VITE_WEBSITE_URL ?? "http://localhost:3000"}${pageInfo[page].path}`}
          target="_blank"
          rel="noreferrer"
          className={buttonVariants({ variant: "outline", size: "sm" })}
        >
          View page
        </a>
      </div>

      {error && <p className="mt-6 text-sm text-destructive">{error}</p>}

      <div className="mt-6 space-y-3">
        {keys.map((key) => {
          const section = byKey.get(key);
          const fieldCount = Object.keys(sectionDefinitions[key].fields).length;
          return (
            <Card
              key={key}
              onMouseEnter={() => setHovered(key)}
              onMouseLeave={() => setHovered(null)}
              className={cn(
                "flex flex-wrap items-center justify-between gap-4 p-5 transition-colors",
                hovered === key && "border-foreground/40 bg-muted/40",
              )}
            >
              <div>
                <CardTitle className="text-base text-foreground">{sectionDefinitions[key].label}</CardTitle>
                <p className="mt-1 text-xs text-muted-foreground">
                  {fieldCount} {fieldCount === 1 ? "field" : "fields"} · <span className="font-mono">{key}</span>
                </p>
              </div>
              <Link
                to={`/pages/${page}/${key}`}
                className={cn(buttonVariants({ size: "sm" }), section ? "" : "opacity-60")}
              >
                Edit section
              </Link>
            </Card>
          );
        })}
      </div>
    </div>
    <PagePreview
      pageLabel={pageInfo[page].label}
      keys={keys}
      highlighted={hovered}
      onHover={setHovered}
      onSelect={(key) => navigate(`/pages/${page}/${key}`)}
    />
    </div>
  );
}
