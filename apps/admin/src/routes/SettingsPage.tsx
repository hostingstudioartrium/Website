import { useEffect, useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Field, inputClass } from "@/components/ui/field";
import { settingsDataSchema, type ContentEntry, type SettingsData } from "@artrium/shared";
import { createEntry, listEntries, updateEntry } from "@/services/admin-api";

const empty: SettingsData = {
  studioEmail: "",
  studioPhone: "",
  studioAddress: "",
  footerNote: "",
};

export function SettingsPage() {
  const [entry, setEntry] = useState<ContentEntry | null>(null);
  const [form, setForm] = useState<SettingsData>(empty);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<{ kind: "ok" | "error"; text: string } | null>(null);

  useEffect(() => {
    listEntries("settings")
      .then((items) => {
        const first = items[0] ?? null;
        setEntry(first);
        if (first) {
          const parsed = settingsDataSchema.safeParse(first.data);
          if (parsed.success) setForm(parsed.data);
        }
      })
      .catch((loadError: unknown) => {
        setMessage({ kind: "error", text: loadError instanceof Error ? loadError.message : "Could not load settings." });
      })
      .finally(() => setLoading(false));
  }, []);

  function update<K extends keyof SettingsData>(key: K, value: SettingsData[K]) {
    setForm((current) => ({ ...current, [key]: value }));
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setMessage(null);
    try {
      // Settings are a single entry: update it if it exists, otherwise create it.
      const saved = entry
        ? await updateEntry("settings", entry.id, { status: "published", data: form })
        : await createEntry("settings", { status: "published", data: form });
      setEntry(saved);
      setMessage({ kind: "ok", text: "Settings saved." });
    } catch (saveError) {
      setMessage({ kind: "error", text: saveError instanceof Error ? saveError.message : "Could not save settings." });
    } finally {
      setSaving(false);
    }
  }

  if (loading) return <p className="text-sm text-muted-foreground">Loading…</p>;

  return (
    <div className="max-w-2xl">
      <h1 className="text-2xl font-semibold">Studio settings</h1>
      <p className="mt-1 text-sm text-muted-foreground">Contact details shown on the website and in the footer.</p>

      <form onSubmit={handleSubmit} className="mt-8 space-y-6">
        <Field label="Studio email" htmlFor="studioEmail">
          <input
            id="studioEmail"
            type="email"
            required
            className={inputClass}
            value={form.studioEmail}
            onChange={(event) => update("studioEmail", event.target.value)}
          />
        </Field>

        <Field label="Phone number" htmlFor="studioPhone">
          <input
            id="studioPhone"
            className={inputClass}
            maxLength={40}
            value={form.studioPhone}
            onChange={(event) => update("studioPhone", event.target.value)}
          />
        </Field>

        <Field label="Studio address" htmlFor="studioAddress">
          <textarea
            id="studioAddress"
            rows={3}
            className={inputClass}
            maxLength={300}
            value={form.studioAddress}
            onChange={(event) => update("studioAddress", event.target.value)}
          />
        </Field>

        <Field label="Footer note" htmlFor="footerNote">
          <input
            id="footerNote"
            className={inputClass}
            maxLength={300}
            value={form.footerNote}
            onChange={(event) => update("footerNote", event.target.value)}
          />
        </Field>

        {message && (
          <p className={message.kind === "ok" ? "text-sm text-green-700" : "text-sm text-destructive"}>{message.text}</p>
        )}

        <Button type="submit" disabled={saving}>
          {saving ? "Saving…" : "Save settings"}
        </Button>
      </form>
    </div>
  );
}
