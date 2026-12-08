import { useState } from "react";
import { Button } from "@/components/ui/button";
import { mediaPreviewUrl, uploadMedia } from "@/services/admin-api";

type MediaKind = "image" | "video" | "model";

type MediaUploadProps = {
  kind: MediaKind;
  /** Key of the stored file, or null when none is set. */
  value: string | null;
  onChange: (key: string | null) => void;
  id: string;
};

const ACCEPT: Record<MediaKind, string> = {
  image: "image/jpeg,image/png,image/webp,image/gif",
  video: "video/mp4,video/webm",
  model: ".glb,model/gltf-binary",
};

export function MediaUpload({ kind, value, onChange, id }: MediaUploadProps) {
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleFile(file: File | undefined) {
    if (!file) return;
    setUploading(true);
    setError(null);
    try {
      const media = await uploadMedia(file);
      onChange(media.key);
    } catch (uploadError) {
      setError(uploadError instanceof Error ? uploadError.message : "Upload failed.");
    } finally {
      setUploading(false);
    }
  }

  return (
    <div className="mt-1 space-y-3">
      {value && kind === "image" && (
        <img src={mediaPreviewUrl(value)} alt="" className="max-h-56 rounded-md border border-border object-cover" />
      )}
      {value && kind === "model" && <p className="text-sm text-muted-foreground">3D model uploaded.</p>}
      {value && kind === "video" && (
        <video src={mediaPreviewUrl(value)} controls muted className="max-h-56 rounded-md border border-border" />
      )}
      <div className="flex flex-wrap items-center gap-3">
        <input
          id={id}
          type="file"
          accept={ACCEPT[kind]}
          disabled={uploading}
          onChange={(event) => void handleFile(event.target.files?.[0])}
          className="text-sm file:mr-3 file:rounded-md file:border file:border-border file:bg-background file:px-3 file:py-1.5 file:text-sm"
        />
        {value && (
          <Button type="button" variant="ghost" size="sm" onClick={() => onChange(null)}>
            Remove {kind}
          </Button>
        )}
        {uploading && <span className="text-sm text-muted-foreground">Uploading…</span>}
      </div>
      {error && <p className="text-sm text-destructive">{error}</p>}
    </div>
  );
}

