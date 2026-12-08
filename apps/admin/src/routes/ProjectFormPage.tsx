import { useEffect, useState, type FormEvent } from "react";
import { Link, useNavigate, useParams } from "react-router";
import { Button } from "@/components/ui/button";
import { Field, inputClass } from "@/components/ui/field";
import { MediaUpload } from "@/components/media/ImageUpload";
import { slugify } from "@/lib/slug";
import { projectCategories, projectDataSchema, type EntryStatus } from "@artrium/shared";
import { createEntry, listEntries, updateEntry } from "@/services/admin-api";

type FormState = {
  title: string;
  slug: string;
  category: (typeof projectCategories)[number];
  summary: string;
  imageKey: string | null;
  status: EntryStatus;
};

const emptyForm: FormState = {
  title: "",
  slug: "",
  category: projectCategories[0],
  summary: "",
  imageKey: null,
  status: "draft",
};

export function ProjectFormPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const isEdit = id !== undefined && id !== "new";

  const [form, setForm] = useState<FormState>(emptyForm);
  const [slugTouched, setSlugTouched] = useState(false);
  const [loading, setLoading] = useState(isEdit);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isEdit) return;
    listEntries("projects")
      .then((items) => {
        const entry = items.find((item) => item.id === id);
        const parsed = entry ? projectDataSchema.safeParse(entry.data) : null;
        if (!entry || !parsed?.success) {
          setError("This project could not be found.");
          return;
        }
        setForm({
          title: parsed.data.title,
          slug: parsed.data.slug,
          category: parsed.data.category,
          summary: parsed.data.summary,
          imageKey: parsed.data.imageKey,
          status: entry.status,
        });
        setSlugTouched(true);
      })
      .catch((loadError: unknown) => {
        setError(loadError instanceof Error ? loadError.message : "Could not load the project.");
      })
      .finally(() => setLoading(false));
  }, [id, isEdit]);

  function update<K extends keyof FormState>(key: K, value: FormState[K]) {
    setForm((current) => ({ ...current, [key]: value }));
  }

  function handleTitleChange(title: string) {
    setForm((current) => ({ ...current, title, slug: slugTouched ? current.slug : slugify(title) }));
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setError(null);
    const input = {
      status: form.status,
      data: {
        title: form.title,
        slug: form.slug,
        category: form.category,
        summary: form.summary,
        imageKey: form.imageKey,
      },
    };
    try {
      if (isEdit && id) {
        await updateEntry("projects", id, input);
      } else {
        await createEntry("projects", input);
      }
      navigate("/projects");
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : "Could not save the project.");
    } finally {
      setSaving(false);
    }
  }

  if (loading) return <p className="text-sm text-muted-foreground">Loading…</p>;

  return (
    <div className="max-w-2xl">
      <Link to="/projects" className="text-sm text-muted-foreground hover:text-foreground">
        ← Back to projects
      </Link>
      <h1 className="mt-3 text-2xl font-semibold">{isEdit ? "Edit project" : "New project"}</h1>

      <form onSubmit={handleSubmit} className="mt-8 space-y-6">
        <Field label="Title" htmlFor="title">
          <input
            id="title"
            className={inputClass}
            required
            maxLength={160}
            value={form.title}
            onChange={(event) => handleTitleChange(event.target.value)}
          />
        </Field>

        <Field label="URL slug" htmlFor="slug" hint="Lowercase letters, numbers and single hyphens.">
          <input
            id="slug"
            className={inputClass}
            required
            pattern="[a-z0-9]+(-[a-z0-9]+)*"
            maxLength={120}
            value={form.slug}
            onChange={(event) => {
              setSlugTouched(true);
              update("slug", event.target.value);
            }}
          />
        </Field>

        <Field label="Category" htmlFor="category">
          <select
            id="category"
            className={inputClass}
            value={form.category}
            onChange={(event) => update("category", event.target.value as FormState["category"])}
          >
            {projectCategories.map((category) => (
              <option key={category} value={category}>
                {category}
              </option>
            ))}
          </select>
        </Field>

        <Field label="Summary" htmlFor="summary" hint="Shown under the project title. Up to 500 characters.">
          <textarea
            id="summary"
            className={inputClass}
            rows={4}
            maxLength={500}
            value={form.summary}
            onChange={(event) => update("summary", event.target.value)}
          />
        </Field>

        <Field label="Image" htmlFor="image">
          <MediaUpload id="image" kind="image" value={form.imageKey} onChange={(key) => update("imageKey", key)} />
        </Field>

        <Field label="Status" htmlFor="status" hint="Only published projects appear on the website.">
          <select
            id="status"
            className={inputClass}
            value={form.status}
            onChange={(event) => update("status", event.target.value as EntryStatus)}
          >
            <option value="draft">Draft</option>
            <option value="published">Published</option>
          </select>
        </Field>

        {error && <p className="text-sm text-destructive">{error}</p>}

        <div className="flex gap-3">
          <Button type="submit" disabled={saving}>
            {saving ? "Saving…" : "Save project"}
          </Button>
          <Button type="button" variant="outline" onClick={() => navigate("/projects")}>
            Cancel
          </Button>
        </div>
      </form>
    </div>
  );
}
