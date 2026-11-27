import { useState } from "react";
import { Bookmark, Check, Copy, ExternalLink, Trash2 } from "lucide-react";
import type { SavedOfferItem } from "../types/parts.ts";

interface SavedOffersViewProps {
  items: SavedOfferItem[];
  onRemoveItem: (id: string) => void;
}

export function SavedOffersView({ items, onRemoveItem }: SavedOffersViewProps) {
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const handleCopy = async (id: string, partNumber: string) => {
    try {
      await navigator.clipboard.writeText(partNumber);
      setCopiedId(id);
      window.setTimeout(() => setCopiedId((curr) => (curr === id ? null : curr)), 1800);
    } catch {
      // Clipboard fallback silent
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold text-zinc-900">Saved Offers</h1>
        <p className="mt-1 text-sm text-zinc-600">
          Bookmarked store prices, OEM part numbers, and purchase links ready when you order.
        </p>
      </div>

      {items.length === 0 ? (
        <div className="bg-white border border-zinc-200 rounded-2xl p-8 text-center">
          <Bookmark className="mx-auto h-8 w-8 text-zinc-400" strokeWidth={1.6} />
          <p className="mt-3 text-sm font-semibold text-zinc-900">No saved offers yet</p>
          <p className="mt-1 text-xs text-zinc-500">
            Search for a part and tap the bookmark button on any store listing to save it here.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {items.map((item) => (
            <div
              key={item.id}
              className="bg-white border border-zinc-200 rounded-2xl p-5 flex flex-col justify-between gap-4 shadow-xs"
            >
              <div>
                <p className="text-xs font-medium text-zinc-500">
                  {item.vehicleLabel}
                  <span aria-hidden="true" className="mx-1.5">·</span>
                  <span>{item.offer.storeName}</span>
                </p>

                <div className="mt-1 flex items-start justify-between gap-3">
                  <div>
                    <h3 className="font-display text-base font-bold text-zinc-900">
                      {item.partName}
                    </h3>
                    <p className="text-xs text-zinc-600 mt-0.5">
                      {item.offer.brand} · {item.offer.partType}
                    </p>
                  </div>
                  <p className="font-mono text-xl font-semibold text-zinc-900 tabular-nums shrink-0">
                    ${item.offer.totalPrice.toFixed(2)}
                  </p>
                </div>

                <div className="mt-3 flex flex-wrap items-center gap-3 text-xs text-zinc-600 bg-[#F7F7F5] rounded-xl px-3 py-2">
                  <span>
                    Store SKU: <strong className="font-mono text-zinc-900">{item.offer.partNumber}</strong>
                  </span>
                  <span aria-hidden="true">·</span>
                  <button
                    type="button"
                    onClick={() => handleCopy(item.id, item.oemPartNumber)}
                    className="inline-flex items-center gap-1 hover:text-[#C2410C]"
                  >
                    <span>OEM:</span>
                    <span className="font-mono font-semibold text-zinc-900">{item.oemPartNumber}</span>
                    {copiedId === item.id ? (
                      <Check className="h-3.5 w-3.5 text-emerald-700" />
                    ) : (
                      <Copy className="h-3.5 w-3.5 text-zinc-400" />
                    )}
                  </button>
                </div>
              </div>

              <div className="flex items-center gap-2 pt-2 border-t border-zinc-100">
                <a
                  href={item.offer.purchaseUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex-1 min-h-[44px] px-4 py-2 rounded-xl bg-[#C2410C] hover:bg-[#9A3412] text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors"
                >
                  <span>Buy at {item.offer.storeName}</span>
                  <ExternalLink className="h-3.5 w-3.5" />
                </a>
                <button
                  type="button"
                  aria-label="Remove saved offer"
                  onClick={() => onRemoveItem(item.id)}
                  className="min-h-[44px] min-w-[44px] rounded-xl border border-zinc-200 text-zinc-500 hover:text-red-700 hover:border-red-200 flex items-center justify-center transition-colors"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
