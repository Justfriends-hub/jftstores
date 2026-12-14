import { Check } from "lucide-react";

export type StoreTheme = {
  id: string;
  slug: string;
  name: string;
  css_config: Record<string, string>;
};

/** Visual theme swatch cards — shared by shop creation (sell.tsx) and
 *  dashboard Store & theme (store-settings.tsx). */
export function ThemePicker({
  themes,
  themeId,
  onSelect,
  loading = false,
}: {
  themes: StoreTheme[];
  themeId: string | null;
  onSelect: (id: string) => void;
  loading?: boolean;
}) {
  if (loading) {
    return (
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3" aria-label="Loading themes">
        {Array.from({ length: 6 }).map((_, i) => (
          <div key={i} className="h-[104px] animate-pulse rounded-2xl border border-border bg-muted/40" />
        ))}
      </div>
    );
  }
  if (themes.length === 0) {
    return (
      <p className="rounded-2xl border border-dashed border-border bg-background p-3 text-xs text-muted-foreground">
        No themes available right now — your shop will use the default JFT look. You can pick a theme later from your dashboard.
      </p>
    );
  }
  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3" role="radiogroup" aria-label="Shop theme">
      {themes.map((t) => {
        const c = t.css_config ?? {};
        const selected = themeId === t.id;
        return (
          <button
            key={t.id}
            type="button"
            role="radio"
            aria-checked={selected}
            onClick={() => onSelect(t.id)}
            className={`relative overflow-hidden rounded-2xl border-2 text-left transition ${
              selected
                ? "border-[var(--brand-green)] ring-2 ring-[var(--brand-green)]/30"
                : "border-border hover:border-foreground/30"
            }`}
          >
            <div className="flex h-16" style={{ background: c.bg ?? "#fff" }}>
              <div className="min-w-0 flex-1 p-2" style={{ color: c.text }}>
                <div className="truncate text-xs font-semibold" style={{ fontFamily: c.fontHead }}>{t.name}</div>
                <div className="truncate text-[10px]" style={{ color: c.muted, fontFamily: c.fontBody }}>Body text</div>
                <span
                  className="mt-1.5 inline-block rounded-full px-2 py-0.5 text-[9px] font-bold"
                  style={{ background: c.primary, color: c.bg ?? "#fff" }}
                >
                  Shop now
                </span>
              </div>
              <div className="w-5 shrink-0" style={{ background: c.primary }} />
              <div className="w-2.5 shrink-0" style={{ background: c.accent }} />
            </div>
            <div className="flex items-center justify-between bg-background px-2 py-1.5 text-xs">
              <span className="truncate font-medium">{t.name}</span>
              {selected && (
                <span className="inline-flex shrink-0 items-center gap-0.5 text-[10px] font-bold text-[var(--brand-green)]">
                  <Check className="h-3 w-3" /> Selected
                </span>
              )}
            </div>
          </button>
        );
      })}
    </div>
  );
}
