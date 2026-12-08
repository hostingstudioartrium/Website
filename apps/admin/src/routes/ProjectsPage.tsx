import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router";
import { Button, buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { projectDataSchema, type ContentEntry } from "@artrium/shared";
import { deleteEntry, listEntries } from "@/services/admin-api";
import { BulkProjectUpload } from "@/components/media/BulkProjectUpload";

export function ProjectsPage() {
  const [items, setItems] = useState<ContentEntry[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      setItems(await listEntries("projects"));
      setError(null);
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : "Could not load projects.");
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  async function handleDelete(entry: ContentEntry) {
    if (!window.confirm(`Delete "${String(entry.data.title)}"? This cannot be undone.`)) return;
    try {
      await deleteEntry("projects", entry.id);
      await load();
    } catch (deleteError) {
      setError(deleteError instanceof Error ? deleteError.message : "Could not delete the project.");
    }
  }

  return (
    <div className="max-w-5xl">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold">Projects</h1>
          <p className="mt-1 text-sm text-muted-foreground">Works shown on the Our Work page.</p>
        </div>
        <Link to="/projects/new" className={buttonVariants()}>
          New project
        </Link>
      </div>

      {error && <p className="mt-6 text-sm text-destructive">{error}</p>}
            <BulkProjectUpload onDone={() => void load()} />
      {items === null && !error && <p className="mt-6 text-sm text-muted-foreground">Loading…</p>}

      {items && items.length === 0 && (
        <p className="mt-6 text-sm text-muted-foreground">No projects yet. Create the first one.</p>
      )}

      {items && items.length > 0 && (
        <div className="mt-6 overflow-x-auto rounded-lg border border-border">
          <table className="w-full text-left text-sm">
            <thead className="bg-muted text-xs tracking-wide text-muted-foreground uppercase">
              <tr>
                <th className="px-4 py-3 font-medium">Title</th>
                <th className="px-4 py-3 font-medium">Category</th>
                <th className="px-4 py-3 font-medium">Status</th>
                <th className="px-4 py-3 text-right font-medium">Actions</th>
              </tr>
            </thead>
            <tbody>
              {items.map((entry) => {
                const parsed = projectDataSchema.safeParse(entry.data);
                return (
                  <tr key={entry.id} className="border-t border-border">
                    <td className="px-4 py-3 font-medium">{parsed.success ? parsed.data.title : entry.slug}</td>
                    <td className="px-4 py-3 text-muted-foreground">{parsed.success ? parsed.data.category : "—"}</td>
                    <td className="px-4 py-3">
                      <span
                        className={cn(
                          "rounded-full px-2.5 py-0.5 text-xs",
                          entry.status === "published" ? "bg-green-100 text-green-800" : "bg-muted text-muted-foreground",
                        )}
                      >
                        {entry.status}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex justify-end gap-2">
                        <Link to={`/projects/${entry.id}`} className={buttonVariants({ variant: "outline", size: "sm" })}>
                          Edit
                        </Link>
                        <Button type="button" variant="ghost" size="sm" onClick={() => void handleDelete(entry)}>
                          Delete
                        </Button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
