import { useEffect, useState, type FormEvent } from "react";
import { Link, useParams } from "react-router";
import {
  isSectionKey,
  pageInfo,
  sectionDefinitions,
  type Field,
  type SectionKey,
} from "@artrium/shared";
import { Button } from "@/components/ui/button";
import { SectionField } from "@/components/sections/SectionField";
import { listSections, saveSection } from "@/services/admin-api";

type Data = Record<string, unknown>;

// Edits one section. The form is generated from its definition in packages/shared.
export function SectionEditPage() {
  const { page, key } = useParams();
  const [data, setData] = useState<Data | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<{ kind: "ok" | "error"; text: string } | null>(null);

  const validKey = key !== undefined && isSectionKey(key);
  const definition = validKey ? sectionDefinitions[key as SectionKey] : null;
  const fields: Record<string, Field> | null = definition ? definition.fields : null;

  useEffect(() => {
    if (!validKey) return;
    listSections()
      .then((sections) => {
        const section = sections.find((item) => item.key === key);
        setData(section ? section.data : {});
      })
      .catch((error: unknown) => setLoadError(error instanceof Error ? error.message : "Could not load the section."));
  }, [key, validKey]);

  if (!validKey || !fields || !definition) {
    return <p className="text-sm text-destructive">Unknown section.</p>;
  }

  const sectionKey = key as SectionKey;
  const pageId = definition.page;

  function setField(name: string, value: unknown) {
    setData((current) => ({ ...(current ?? {}), [name]: value }));
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!data) return;
    setSaving(true);
    setMessage(null);
    try {
      await saveSection(sectionKey, data);
      setMessage({ kind: "ok", text: "Section saved. It goes live after publishing: see Publish on the Dashboard." });
    } catch (error) {
      setMessage({ kind: "error", text: error instanceof Error ? error.message : "Could not save the section." });
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="max-w-2xl">
      <Link to={`/pages/${page}`} className="text-sm text-muted-foreground hover:text-foreground">
        ← {pageInfo[pageId].label}
      </Link>
      <h1 className="mt-3 text-2xl font-semibold">{definition.label}</h1>
      <p className="mt-1 font-mono text-xs text-muted-foreground">{sectionKey}</p>

      {loadError && <p className="mt-6 text-sm text-destructive">{loadError}</p>}
      {!data && !loadError && <p className="mt-6 text-sm text-muted-foreground">Loading…</p>}

      {data && (
        <form onSubmit={handleSubmit} className="mt-8 space-y-6">
          {Object.entries(fields).map(([name, field]) => (
            <SectionField
              key={name}
              id={`${sectionKey}-${name}`}
              field={field}
              value={data[name]}
              onChange={(value) => setField(name, value)}
            />
          ))}

          {message && (
            <p className={message.kind === "ok" ? "text-sm text-green-700" : "text-sm text-destructive"}>{message.text}</p>
          )}

          <Button type="submit" disabled={saving}>
            {saving ? "Saving…" : "Save section"}
          </Button>
        </form>
      )}
    </div>
  );
}
