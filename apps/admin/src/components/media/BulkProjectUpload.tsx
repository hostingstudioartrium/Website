import { useId, useState, type ChangeEvent } from "react";
import { projectCategories, projectDataSchema, type EntryStatus } from "@artrium/shared";
import { createEntry, uploadMedia } from "@/services/admin-api";

type Category = (typeof projectCategories)[number];

type Props = {
  /** Called after the batch finishes, so the page can reload its list. */
  onDone: () => void;
};

const ACCEPT = "image/jpeg,image/png,image/webp,image/gif";

// "pavilion_night-01.jpg" -> "pavilion night 01"
function titleFromFilename(name: string): string {
  const base = name.replace(/\.[^.]+$/, "").replace(/[-_]+/g, " ").replace(/\s+/g, " ").trim();
  return (base || "Untitled project").slice(0, 160);
}

// "pavilion night 01" -> "pavilion-night-01-3f9a1c". The random end keeps slugs unique.
function slugFromTitle(title: string): string {
  const base =
    title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 100) || "project";
  return `${base}-${crypto.randomUUID().slice(0, 6)}`;
}

// Upload many images at once. Each image becomes its own project in the chosen category.
export function BulkProjectUpload({ onDone }: Props) {
  const id = useId();
  const [category, setCategory] = useState<Category>(projectCategories[0]);
  const [status, setStatus] = useState<EntryStatus>("published");
  const [progress, setProgress] = useState<{ done: number; total: number } | null>(null);
  const [failures, setFailures] = useState<string[]>([]);

  async function uploadAll(files: File[]) {
    setFailures([]);
    setProgress({ done: 0, total: files.length });
    const failed: string[] = [];

    // One file at a time: stays within free-tier Worker limits and gives clear progress.
    for (const [index, file] of files.entries()) {
      try {
        const media = await uploadMedia(file);
        const title = titleFromFilename(file.name);
        // Check the data with the same schema the API uses before sending it.
        const data = projectDataSchema.parse({
          title,
          slug: slugFromTitle(title),
          category,
          summary: "",
          imageKey: media.key,
        });
        await createEntry("projects", { status, data });
      } catch (error) {
        failed.push(`${file.name}: ${error instanceof Error ? error.message : "upload failed"}`);
      }
      setProgress({ done: index + 1, total: files.length });
    }

    setFailures(failed);
    setProgress(null);
    onDone();
  }

  function handleChange(event: ChangeEvent<HTMLInputElement>) {
    const files = Array.from(event.currentTarget.files ?? []);
    // Clear the input so the same files can be chosen again later.
    event.currentTarget.value = "";
    if (files.length > 0) void uploadAll(files);
  }

  const busy = progress !== null;

  return (
    <div className="mt-6 rounded-lg border border-border p-4">
      <h2 className="font-medium">Bulk upload</h2>
      <p className="mt-1 text-sm text-muted-foreground">
        Choose a category, then select several images. Each image becomes a project, titled from its file name.
      </p>

      <div className="mt-4 flex flex-wrap items-end gap-4">
        <label className="text-sm">
          <span className="mb-1 block text-muted-foreground">Category</span>
          <select
            value={category}
            disabled={busy}
            onChange={(event) => setCategory(event.target.value as Category)}
            className="rounded-md border border-border bg-background px-3 py-1.5"
          >
            {projectCategories.map((option) => (
              <option key={option} value={option}>
                {option}
              </option>
            ))}
          </select>
        </label>

        <label className="text-sm">
          <span className="mb-1 block text-muted-foreground">Status</span>
          <select
            value={status}
            disabled={busy}
            onChange={(event) => setStatus(event.target.value as EntryStatus)}
            className="rounded-md border border-border bg-background px-3 py-1.5"
          >
            <option value="published">Published</option>
            <option value="draft">Draft</option>
          </select>
        </label>

        <label htmlFor={id} className="text-sm">
          <span className="mb-1 block text-muted-foreground">Images</span>
          <input
            id={id}
            type="file"
            accept={ACCEPT}
            multiple
            disabled={busy}
            onChange={handleChange}
            className="text-sm file:mr-3 file:rounded-md file:border file:border-border file:bg-background file:px-3 file:py-1.5 file:text-sm"
          />
        </label>
      </div>

      {progress && (
        <p className="mt-3 text-sm text-muted-foreground" role="status">
          Uploading {progress.done} of {progress.total}…
        </p>
      )}

      {failures.length > 0 && (
        <ul className="mt-3 space-y-1 text-sm text-destructive">
          {failures.map((failure) => (
            <li key={failure}>{failure}</li>
          ))}
        </ul>
      )}
    </div>
  );
}