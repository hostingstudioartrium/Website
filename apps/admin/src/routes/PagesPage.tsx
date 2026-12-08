import { useEffect, useState } from "react";
import { Link } from "react-router";
import { pageIds, pageInfo, sectionKeysForPage, type AdminSection } from "@artrium/shared";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardTitle } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import { listSections } from "@/services/admin-api";

// Lists the pages of the website. Each page opens its sections for editing.
export function PagesPage() {
  const [sections, setSections] = useState<AdminSection[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    listSections()
      .then(setSections)
      .catch((loadError: unknown) => setError(loadError instanceof Error ? loadError.message : "Could not load pages."));
  }, []);

  return (
    <div className="max-w-3xl">
      <h1 className="text-2xl font-semibold">Pages</h1>
      <p className="mt-1 text-sm text-muted-foreground">
        Edit the text, images and videos of each section. Changes appear on the website after it is rebuilt.
      </p>

      {error && <p className="mt-6 text-sm text-destructive">{error}</p>}

      <div className="mt-6 grid gap-4 sm:grid-cols-2">
        {pageIds.map((page) => {
          const count = sectionKeysForPage(page).length;
          return (
            <Card key={page}>
              <CardTitle>{pageInfo[page].label}</CardTitle>
              <p className="mt-2 text-sm text-muted-foreground">
                {count} {count === 1 ? "section" : "sections"} · <span className="font-mono text-xs">{pageInfo[page].path}</span>
              </p>
              <Link
                to={`/pages/${page}`}
                className={cn(buttonVariants({ variant: "outline", size: "sm" }), "mt-4")}
                aria-disabled={sections === null}
              >
                Edit sections
              </Link>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
