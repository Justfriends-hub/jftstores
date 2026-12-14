import { Copy, Share2 } from "lucide-react";
import { toast } from "sonner";

// Copy/share the owner's public store link. Clipboard first, native
// share sheet as fallback (older iOS Safari), prompt as last resort.
export function CopyStoreLink({ slug, storeName, dark = false }: {
  slug: string; storeName?: string; dark?: boolean;
}) {
  const url = `https://jftstores.shop/store/${slug}`;

  async function copy() {
    try {
      await navigator.clipboard.writeText(url);
      toast.success("Store link copied");
      return;
    } catch { /* fall through to share */ }
    if (navigator.share) {
      try {
        await navigator.share({
          title: storeName ? `${storeName} on JFT Stores` : "My store on JFT Stores",
          text: "Negotiate the price, pay protected — shop my store on JFT Stores:",
          url,
        });
        return;
      } catch { /* user cancelled share */ return; }
    }
    window.prompt("Copy your store link:", url);
  }

  return (
    <button
      type="button" onClick={() => void copy()}
      className={dark
        ? "inline-flex h-11 items-center gap-2 rounded-full bg-white/10 px-5 text-sm font-semibold text-white ring-1 ring-white/40 backdrop-blur transition hover:bg-white/20"
        : "inline-flex items-center gap-1.5 rounded-full border border-border bg-card px-3.5 py-2 text-xs font-semibold shadow-sm transition hover:bg-muted/60"}
    >
      {dark ? <Share2 className="h-4 w-4" /> : <Copy className="h-3.5 w-3.5 text-[var(--brand-orange)]" />}
      Copy store link
    </button>
  );
}
