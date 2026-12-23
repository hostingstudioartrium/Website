import type { Field, ScalarField, ListField } from "@artrium/shared";
import { Button } from "@/components/ui/button";
import { Field as FieldWrapper, inputClass } from "@/components/ui/field";
import { MediaUpload } from "@/components/media/ImageUpload";

type Props = {
  id: string;
  field: Field;
  value: unknown;
  onChange: (value: unknown) => void;
};

type Item = Record<string, unknown>;

/** Renders one editable field. Lists render their items recursively with the same component. */
export function SectionField({ id, field, value, onChange }: Props) {
  if (field.kind === "list") {
    return <ListEditor id={id} field={field} value={value} onChange={onChange} />;
  }
  return <ScalarInput id={id} field={field} value={value} onChange={onChange} label={field.label} />;
}

type ScalarProps = {
  id: string;
  field: ScalarField;
  value: unknown;
  onChange: (value: unknown) => void;
  label: string;
};

function ScalarInput({ id, field, value, onChange, label }: ScalarProps) {
  if (field.kind === "text") {
    return (
      <FieldWrapper label={label} htmlFor={id} hint={`Up to ${field.max} characters.`}>
        <input
          id={id}
          className={inputClass}
          maxLength={field.max}
          value={typeof value === "string" ? value : ""}
          onChange={(event) => onChange(event.target.value)}
        />
      </FieldWrapper>
    );
  }

  if (field.kind === "textarea") {
    return (
      <FieldWrapper label={label} htmlFor={id} hint="Line breaks are kept on the website.">
        <textarea
          id={id}
          rows={4}
          className={inputClass}
          maxLength={field.max}
          value={typeof value === "string" ? value : ""}
          onChange={(event) => onChange(event.target.value)}
        />
      </FieldWrapper>
    );
  }

  return (
    <FieldWrapper label={label} htmlFor={id}>
      <MediaUpload
        id={id}
        kind={field.kind}
        shape={field.kind === "image" ? field.shape : undefined}
        value={typeof value === "string" ? value : null}
        onChange={(key) => onChange(key)}
      />
    </FieldWrapper>
  );
}

type ListProps = {
  id: string;
  field: ListField<Record<string, ScalarField>>;
  value: unknown;
  onChange: (value: unknown) => void;
};

function ListEditor({ id, field, value, onChange }: ListProps) {
  const items: Item[] = Array.isArray(value) ? (value as Item[]) : [];

  function setItems(next: Item[]) {
    onChange(next);
  }

  function emptyItem(): Item {
    return Object.fromEntries(
      Object.entries(field.fields).map(([name, subField]) => [name, subField.kind === "image" || subField.kind === "video" ? null : ""]),
    );
  }

  function move(index: number, delta: number) {
    const target = index + delta;
    if (target < 0 || target >= items.length) return;
    const next = [...items];
    const [moved] = next.splice(index, 1);
    if (moved) next.splice(target, 0, moved);
    setItems(next);
  }

  return (
    <div className="space-y-3">
      <p className="text-sm font-medium">{field.label}</p>
      {items.map((item, index) => (
        <div key={index} className="space-y-4 rounded-lg border border-border bg-muted/40 p-4">
          <div className="flex items-center justify-between">
            <span className="text-xs tracking-wide text-muted-foreground uppercase">
              {field.itemLabel} {index + 1}
            </span>
            <div className="flex gap-1">
              <Button type="button" variant="ghost" size="sm" onClick={() => move(index, -1)} disabled={index === 0}>
                Up
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => move(index, 1)}
                disabled={index === items.length - 1}
              >
                Down
              </Button>
              <Button type="button" variant="ghost" size="sm" onClick={() => setItems(items.filter((_, i) => i !== index))}>
                Remove
              </Button>
            </div>
          </div>
          {Object.entries(field.fields).map(([name, subField]) => (
            <ScalarInput
              key={name}
              id={`${id}-${index}-${name}`}
              field={subField}
              label={subField.label}
              value={item[name]}
              onChange={(next) => {
                const updated = [...items];
                updated[index] = { ...item, [name]: next };
                setItems(updated);
              }}
            />
          ))}
        </div>
      ))}
      {items.length < field.maxItems ? (
        <Button type="button" variant="outline" size="sm" onClick={() => setItems([...items, emptyItem()])}>
          Add {field.itemLabel.toLowerCase()}
        </Button>
      ) : (
        <p className="text-xs text-muted-foreground">Maximum of {field.maxItems} items reached.</p>
      )}
    </div>
  );
}
