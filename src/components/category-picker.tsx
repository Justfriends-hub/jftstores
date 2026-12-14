import { Check } from "lucide-react";
import { CATEGORY_BATCHES } from "@/lib/constants";

// Grouped multi-select for store categories (Mark, 14 Dec 2026):
// Gadgets batch / Clothes batch / More categories. Existing chip style,
// no design change.
export function CategoryPicker({
  value,
  onChange,
  disabled = false,
}: {
  value: string[];
  onChange: (next: string[]) => void;
  disabled?: boolean;
}) {
  function toggle(cat: string) {
    if (disabled) return;
    onChange(value.includes(cat) ? value.filter((c) => c !== cat) : [...value, cat]);
  }
  return (
    <div className="space-y-3">
      {CATEGORY_BATCHES.map((batch) => (
        <div key={batch.name}>
          <p className="text-xs font-bold text-[var(--brand-green-deep)]">
            {batch.name} <span className="font-normal text-muted-foreground">— {batch.blurb}</span>
          </p>
          <div className="mt-1.5 flex flex-wrap gap-1.5">
            {batch.categories.map((cat) => {
              const selected = value.includes(cat);
              return (
                <button
                  key={cat}
                  type="button"
                  disabled={disabled}
                  aria-pressed={selected}
                  onClick={() => toggle(cat)}
                  className={`inline-flex h-9 items-center gap-1 rounded-full border px-3 text-xs font-semibold transition disabled:opacity-50 ${
                    selected
                      ? "border-[var(--brand-green)] bg-[var(--brand-green)] text-white shadow-sm"
                      : "border-border bg-background text-[var(--brand-green-deep)] hover:border-[var(--brand-green)]/60"
                  }`}
                >
                  {selected && <Check className="h-3.5 w-3.5" />}
                  {cat}
                </button>
              );
            })}
          </div>
        </div>
      ))}
    </div>
  );
}
