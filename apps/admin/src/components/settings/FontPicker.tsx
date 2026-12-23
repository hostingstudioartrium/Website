import { useEffect, useId, useState } from "react";
import { googleFontsCssUrl, type FontChoice, type GoogleFont } from "@artrium/shared";
import { Button } from "@/components/ui/button";
import { inputClass } from "@/components/ui/field";

// The weights a site usually needs: the ones the font has among these, or its first three when it has none of them.
const USUAL_WEIGHTS = [300, 400, 500, 600, 700];

function weightsOf(font: GoogleFont): number[] {
  const usual = font.weights.filter((weight) => USUAL_WEIGHTS.includes(weight));
  return usual.length > 0 ? usual : font.weights.slice(0, 3);
}

type Props = {
  id: string;
  label: string;
  value: FontChoice | null;
  /** Every font on Google Fonts, or null while the list is loading. */
  fonts: GoogleFont[] | null;
  onChange: (font: FontChoice | null) => void;
};

/** Pick any Google Font by typing its name (the list suggests names as you type). Shows a preview of the choice. */
export function FontPicker({ id, label, value, fonts, onChange }: Props) {
  const listId = useId();
  const [text, setText] = useState(value?.family ?? "");
  const [note, setNote] = useState<string | null>(null);

  // Loads the chosen font into this page, so the preview shows it before anything is published.
  useEffect(() => {
    if (!value) return;
    const link = document.createElement("link");
    link.rel = "stylesheet";
    link.href = googleFontsCssUrl(value);
    document.head.append(link);
    return () => link.remove();
  }, [value]);

  function change(next: string) {
    setText(next);
    const name = next.trim();
    if (name === "") {
      setNote(null);
      onChange(null);
      return;
    }
    const match = fonts?.find((font) => font.family.toLowerCase() === name.toLowerCase());
    if (match) {
      setNote(null);
      onChange({ family: match.family, weights: weightsOf(match) });
    } else {
      setNote("Pick a name from the list. Until then the last font you picked is kept.");
    }
  }

  return (
    <div>
      <label htmlFor={id} className="block text-sm font-medium">
        {label}
      </label>
      <input
        id={id}
        list={listId}
        className={`${inputClass} mt-1`}
        value={text}
        disabled={fonts === null}
        placeholder={fonts === null ? "Loading fonts…" : "Type a font name, for example Lora"}
        onChange={(event) => change(event.target.value)}
      />
      <datalist id={listId}>
        {fonts?.map((font) => (
          <option key={font.family} value={font.family} />
        ))}
      </datalist>
      {note && <p className="mt-1 text-sm text-muted-foreground">{note}</p>}

      {value ? (
        <div className="mt-3 flex flex-wrap items-end gap-3">
          <p className="text-2xl leading-snug" style={{ fontFamily: `"${value.family}", sans-serif`, fontWeight: value.weights.includes(400) ? 400 : value.weights[0] }}>
            ARTRIUM — Architecture &amp; Experiential Design
          </p>
          <Button type="button" variant="ghost" size="sm" onClick={() => change("")}>
            Use the built-in font
          </Button>
        </div>
      ) : (
        <p className="mt-2 text-sm text-muted-foreground">The website&apos;s built-in font is used.</p>
      )}
    </div>
  );
}
