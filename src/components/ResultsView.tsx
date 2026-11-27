import { useMemo, useState } from "react";
import {
  Bookmark,
  Check,
  Copy,
  ExternalLink,
  Globe,
  ShieldCheck,
  Tag,
  Truck,
} from "lucide-react";
import type { PartsSearchResponse, StoreOffer } from "../types/parts.ts";

interface ResultsViewProps {
  data: PartsSearchResponse;
  savedOfferIds: Set<string>;
  onToggleSaveOffer: (offer: StoreOffer, data: PartsSearchResponse) => void;
  onSearchInterchange: (partNumber: string) => void;
}

type StoreFilterMode = "all" | "oem" | "aftermarket" | "free-shipping";
type SortMode = "total" | "item" | "store";

export function ResultsView({
  data,
  savedOfferIds,
  onToggleSaveOffer,
  onSearchInterchange,
}: ResultsViewProps) {
  const [filterMode, setFilterMode] = useState<StoreFilterMode>("all");
  const [sortMode, setSortMode] = useState<SortMode>("total");
  const [copiedSku, setCopiedSku] = useState<string | null>(null);

  const cheapestOffer = useMemo(() => {
    if (data.offers.length === 0) return null;
    return data.offers.reduce((min, item) => (item.totalPrice < min.totalPrice ? item : min), data.offers[0]);
  }, [data.offers]);

  const highestPrice = useMemo(() => {
    if (data.offers.length === 0) return 0;
    return Math.max(...data.offers.map((o) => o.totalPrice));
  }, [data.offers]);

  const maxSavings = cheapestOffer
    ? Math.max(0, Number((highestPrice - cheapestOffer.totalPrice).toFixed(2)))
    : 0;

  const filteredOffers = useMemo(() => {
    const base = data.offers.filter((offer) => {
      if (filterMode === "oem") return offer.partType === "OEM";
      if (filterMode === "aftermarket") return offer.partType !== "OEM";
      if (filterMode === "free-shipping") {
        return offer.shippingCost === 0 || offer.shippingText.toLowerCase().includes("free");
      }
      return true;
    });

    return [...base].sort((a, b) => {
      if (sortMode === "item") return a.price - b.price;
      if (sortMode === "store") return a.storeName.localeCompare(b.storeName);
      return a.totalPrice - b.totalPrice;
    });
  }, [data.offers, filterMode, sortMode]);

  const handleCopy = async (sku: string) => {
    try {
      await navigator.clipboard.writeText(sku);
      setCopiedSku(sku);
      window.setTimeout(() => setCopiedSku((curr) => (curr === sku ? null : curr)), 1800);
    } catch {
      // Clipboard fallback silent
    }
  };

  const offerSaveKey = (offer: StoreOffer) => `${data.vehicleLabel}::${offer.storeName}::${offer.partNumber}`;

  return (
    <div className="space-y-6">
      {/* Summary Header */}
      <div className="px-1">
        <p className="text-xs font-medium text-zinc-500">
          {data.vehicleLabel}
          <span aria-hidden="true" className="mx-1.5">·</span>
          <span>{data.offers.length} stores compared</span>
          {maxSavings > 1 && (
            <>
              <span aria-hidden="true" className="mx-1.5">·</span>
              <span className="text-emerald-700 font-semibold">
                Up to ${maxSavings.toFixed(2)} savings found
              </span>
            </>
          )}
        </p>
        <h2 className="mt-1 font-display text-xl sm:text-2xl font-bold text-zinc-900 text-balance">
          {data.manufacturerInfo.partName}
        </h2>
        <p className="mt-1.5 text-sm text-zinc-600 leading-relaxed max-w-3xl">{data.summary}</p>
      </div>

      {/* Main Responsive Grid: Cheapest Spotlight + Manufacturer Spec Sheet */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Cheapest Offer Spotlight */}
        {cheapestOffer && (
          <section
            aria-label="Cheapest store match"
            className="lg:col-span-7 bg-white border border-emerald-700/30 rounded-2xl p-5 sm:p-6 shadow-xs"
          >
            <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-zinc-100">
              <div className="flex items-center gap-2 text-xs font-semibold text-emerald-800">
                <Tag className="h-4 w-4 text-emerald-700" />
                <span>Cheapest Match Found</span>
                <span aria-hidden="true" className="text-zinc-300">·</span>
                <span className="text-zinc-600 font-medium">{cheapestOffer.partType}</span>
              </div>
              <span className="text-xs font-medium text-zinc-500">{cheapestOffer.availability}</span>
            </div>

            <div className="mt-4 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
              <div>
                <p className="text-sm font-medium text-zinc-500">{cheapestOffer.storeName}</p>
                <h3 className="mt-0.5 font-display text-xl sm:text-2xl font-bold text-zinc-900">
                  {cheapestOffer.brand}
                </h3>
                <div className="mt-2 flex flex-wrap items-center gap-2 text-xs text-zinc-600">
                  <span>Part #</span>
                  <button
                    type="button"
                    onClick={() => handleCopy(cheapestOffer.partNumber)}
                    className="inline-flex items-center gap-1.5 font-mono font-semibold text-zinc-900 hover:text-[#C2410C] min-h-[32px]"
                  >
                    <span>{cheapestOffer.partNumber}</span>
                    {copiedSku === cheapestOffer.partNumber ? (
                      <Check className="h-3.5 w-3.5 text-emerald-700" />
                    ) : (
                      <Copy className="h-3.5 w-3.5 text-zinc-400" />
                    )}
                  </button>
                  <span aria-hidden="true">·</span>
                  <span>{cheapestOffer.warranty}</span>
                </div>
              </div>

              <div className="sm:text-right">
                <p className="font-mono text-3xl sm:text-4xl font-semibold text-zinc-900 tabular-nums">
                  ${cheapestOffer.totalPrice.toFixed(2)}
                </p>
                <p className="mt-1 text-xs text-zinc-500 font-mono tabular-nums">
                  ${cheapestOffer.price.toFixed(2)} item +{" "}
                  {cheapestOffer.shippingCost === 0
                    ? cheapestOffer.shippingText
                    : `$${cheapestOffer.shippingCost.toFixed(2)} shipping`}
                </p>
              </div>
            </div>

            {cheapestOffer.notes && (
              <p className="mt-3 text-sm text-zinc-600 leading-relaxed">{cheapestOffer.notes}</p>
            )}

            <div className="mt-5 flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
              <a
                href={cheapestOffer.purchaseUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="flex-1 min-h-[48px] px-5 py-3 rounded-xl bg-[#C2410C] hover:bg-[#9A3412] text-white font-semibold text-sm flex items-center justify-center gap-2 transition-colors active:scale-[0.99]"
              >
                <span>Buy at {cheapestOffer.storeName}</span>
                <ExternalLink className="h-4 w-4 shrink-0" />
              </a>

              <button
                type="button"
                onClick={() => onToggleSaveOffer(cheapestOffer, data)}
                className={`min-h-[48px] px-4 py-3 rounded-xl border text-sm font-medium flex items-center justify-center gap-2 transition-colors ${
                  savedOfferIds.has(offerSaveKey(cheapestOffer))
                    ? "bg-zinc-900 text-white border-zinc-900"
                    : "bg-white text-zinc-700 border-zinc-300 hover:bg-zinc-50"
                }`}
              >
                <Bookmark
                  className="h-4 w-4 shrink-0"
                  fill={savedOfferIds.has(offerSaveKey(cheapestOffer)) ? "currentColor" : "none"}
                />
                <span>
                  {savedOfferIds.has(offerSaveKey(cheapestOffer)) ? "Saved" : "Save Offer"}
                </span>
              </button>
            </div>
          </section>
        )}

        {/* Manufacturer & OEM Part Number Information */}
        <section
          aria-label="Manufacturer and OEM part number information"
          className="lg:col-span-5 bg-white border border-zinc-200 rounded-2xl p-5 sm:p-6 shadow-xs"
        >
          <div className="flex items-center justify-between gap-2 pb-3 border-b border-zinc-100">
            <div className="flex items-center gap-2 text-xs font-semibold text-zinc-900">
              <ShieldCheck className="h-4 w-4 text-zinc-700" />
              <span>Manufacturer & OEM Part Info</span>
            </div>
            <span className="text-xs text-zinc-500">{data.manufacturerInfo.partCategory}</span>
          </div>

          <div className="mt-4 space-y-4">
            <div className="flex items-center justify-between gap-3 bg-[#F7F7F5] rounded-xl p-3.5 border border-zinc-200/80">
              <div className="min-w-0">
                <p className="text-xs font-medium text-zinc-500">
                  {data.manufacturerInfo.oemManufacturer} · Primary OEM #
                </p>
                <p className="mt-0.5 font-mono text-base sm:text-lg font-semibold text-zinc-900 truncate tabular-nums">
                  {data.manufacturerInfo.oemPartNumber}
                </p>
              </div>
              <button
                type="button"
                onClick={() => handleCopy(data.manufacturerInfo.oemPartNumber)}
                className="min-h-[40px] min-w-[44px] px-3 py-2 rounded-lg bg-white border border-zinc-200 text-xs font-medium text-zinc-700 hover:text-zinc-900 hover:border-zinc-300 flex items-center gap-1.5 shrink-0 transition-colors"
              >
                {copiedSku === data.manufacturerInfo.oemPartNumber ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-emerald-700" />
                    <span className="text-emerald-700">Copied</span>
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" />
                    <span>Copy</span>
                  </>
                )}
              </button>
            </div>

            {data.manufacturerInfo.alternateOemNumbers.length > 0 && (
              <div>
                <p className="text-xs font-medium text-zinc-500">Superseded / Alternate OEM #s</p>
                <div className="mt-1.5 flex flex-wrap gap-2">
                  {data.manufacturerInfo.alternateOemNumbers.map((alt) => (
                    <button
                      key={alt}
                      type="button"
                      onClick={() => handleCopy(alt)}
                      className="min-h-[34px] px-2.5 py-1 rounded-lg bg-zinc-50 border border-zinc-200 font-mono text-xs text-zinc-800 hover:border-zinc-300 inline-flex items-center gap-1.5"
                    >
                      <span>{alt}</span>
                      {copiedSku === alt ? (
                        <Check className="h-3 w-3 text-emerald-700" />
                      ) : (
                        <Copy className="h-3 w-3 text-zinc-400" />
                      )}
                    </button>
                  ))}
                </div>
              </div>
            )}

            <div>
              <p className="text-xs font-medium text-zinc-500">Fitment Notes</p>
              <p className="mt-1 text-xs sm:text-sm text-zinc-700 leading-relaxed">
                {data.manufacturerInfo.fitmentNotes}
              </p>
            </div>

            {data.manufacturerInfo.interchangeNumbers.length > 0 && (
              <div>
                <p className="text-xs font-medium text-zinc-500 mb-1.5">
                  Interchange / Cross-Reference Numbers
                </p>
                <div className="divide-y divide-zinc-100 border-t border-b border-zinc-100">
                  {data.manufacturerInfo.interchangeNumbers.slice(0, 5).map((item) => (
                    <div
                      key={`${item.brand}-${item.partNumber}`}
                      className="flex items-center justify-between py-2 gap-3 text-xs"
                    >
                      <span className="text-zinc-600 font-medium truncate">{item.brand}</span>
                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => onSearchInterchange(item.partNumber)}
                          className="font-mono font-semibold text-zinc-900 hover:text-[#C2410C] underline decoration-zinc-300 underline-offset-2"
                        >
                          {item.partNumber}
                        </button>
                        <button
                          type="button"
                          aria-label={`Copy ${item.partNumber}`}
                          onClick={() => handleCopy(item.partNumber)}
                          className="p-1 text-zinc-400 hover:text-zinc-700"
                        >
                          {copiedSku === item.partNumber ? (
                            <Check className="h-3.5 w-3.5 text-emerald-700" />
                          ) : (
                            <Copy className="h-3.5 w-3.5" />
                          )}
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {data.manufacturerInfo.specs.length > 0 && (
              <div>
                <p className="text-xs font-medium text-zinc-500 mb-1.5">Technical Specifications</p>
                <dl className="divide-y divide-zinc-100 border-t border-zinc-100">
                  {data.manufacturerInfo.specs.slice(0, 5).map((spec) => (
                    <div key={spec.label} className="flex items-center justify-between py-2 gap-3 text-xs">
                      <dt className="text-zinc-500">{spec.label}</dt>
                      <dd className="font-medium text-zinc-900 text-right tabular-nums">{spec.value}</dd>
                    </div>
                  ))}
                </dl>
              </div>
            )}
          </div>
        </section>
      </div>

      {/* All Auto Parts Stores Comparison */}
      <section aria-label="Store price comparison" className="bg-white border border-zinc-200 rounded-2xl shadow-xs overflow-hidden">
        <div className="p-4 sm:p-5 border-b border-zinc-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h3 className="font-display text-base sm:text-lg font-bold text-zinc-900">
              All Store Listings
            </h3>
            <p className="text-xs text-zinc-500">
              Sorted by total price including shipping · Tap any store to buy directly
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Filter Tabs */}
            <div className="flex items-center gap-1 p-1 bg-zinc-100 rounded-lg overflow-x-auto">
              {(
                [
                  { id: "all", label: "All" },
                  { id: "oem", label: "OEM" },
                  { id: "aftermarket", label: "Aftermarket" },
                  { id: "free-shipping", label: "Free Shipping" },
                ] as Array<{ id: StoreFilterMode; label: string }>
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setFilterMode(tab.id)}
                  className={`min-h-[34px] px-2.5 py-1 text-xs font-medium rounded-md whitespace-nowrap transition-colors ${
                    filterMode === tab.id
                      ? "bg-white text-zinc-900 shadow-xs"
                      : "text-zinc-600 hover:text-zinc-900"
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            {/* Sort Select */}
            <select
              aria-label="Sort store listings"
              value={sortMode}
              onChange={(e) => setSortMode(e.target.value as SortMode)}
              className="min-h-[40px] rounded-lg border border-zinc-200 bg-white px-2.5 text-xs font-medium text-zinc-700 focus:border-[#C2410C] focus:outline-none"
            >
              <option value="total">Sort: Lowest Total</option>
              <option value="item">Sort: Item Price</option>
              <option value="store">Sort: Store A–Z</option>
            </select>
          </div>
        </div>

        {filteredOffers.length === 0 ? (
          <div className="p-8 text-center">
            <p className="text-sm font-medium text-zinc-700">
              No store listings match this filter.
            </p>
            <button
              type="button"
              onClick={() => setFilterMode("all")}
              className="mt-3 min-h-[40px] px-4 py-2 text-xs font-medium text-[#C2410C] hover:underline"
            >
              Show all {data.offers.length} store listings
            </button>
          </div>
        ) : (
          <div className="divide-y divide-zinc-200">
            {filteredOffers.map((offer) => {
              const isCheapest = cheapestOffer?.id === offer.id;
              const isSaved = savedOfferIds.has(offerSaveKey(offer));
              return (
                <div
                  key={offer.id}
                  className={`p-4 sm:px-6 sm:py-4 transition-colors ${
                    isCheapest ? "bg-emerald-50/35" : "hover:bg-zinc-50/70"
                  }`}
                >
                  <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                    {/* Store & Part Info */}
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2 text-xs text-zinc-500">
                        <span className="font-semibold text-zinc-900 text-sm">{offer.storeName}</span>
                        <span aria-hidden="true">·</span>
                        <span>{offer.partType}</span>
                        {isCheapest && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="font-semibold text-emerald-700">Lowest Price</span>
                          </>
                        )}
                      </div>

                      <p className="mt-1 text-sm font-semibold text-zinc-900">
                        {offer.brand}{" "}
                        <span className="font-mono font-medium text-zinc-600 text-xs">
                          #{offer.partNumber}
                        </span>
                      </p>

                      <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-zinc-500">
                        <span className="inline-flex items-center gap-1">
                          <Truck className="h-3.5 w-3.5 text-zinc-400" />
                          <span>{offer.shippingText}</span>
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>{offer.availability}</span>
                        <span aria-hidden="true">·</span>
                        <span>{offer.warranty}</span>
                      </div>
                    </div>

                    {/* Price & Action */}
                    <div className="flex items-center justify-between md:justify-end gap-4 pt-2 md:pt-0 border-t md:border-t-0 border-zinc-100">
                      <div className="md:text-right">
                        <p className="font-mono text-lg sm:text-xl font-semibold text-zinc-900 tabular-nums">
                          ${offer.totalPrice.toFixed(2)}
                        </p>
                        <p className="text-[11px] text-zinc-500 font-mono tabular-nums">
                          ${offer.price.toFixed(2)} + ${offer.shippingCost.toFixed(2)} ship
                        </p>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          aria-label={isSaved ? "Remove saved offer" : "Save offer"}
                          onClick={() => onToggleSaveOffer(offer, data)}
                          className={`min-h-[44px] min-w-[44px] rounded-xl border flex items-center justify-center transition-colors ${
                            isSaved
                              ? "bg-zinc-900 text-white border-zinc-900"
                              : "bg-white text-zinc-600 border-zinc-200 hover:bg-zinc-50"
                          }`}
                        >
                          <Bookmark className="h-4 w-4" fill={isSaved ? "currentColor" : "none"} />
                        </button>

                        <a
                          href={offer.purchaseUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className={`min-h-[44px] px-4 py-2 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap transition-colors ${
                            isCheapest
                              ? "bg-[#C2410C] hover:bg-[#9A3412] text-white"
                              : "bg-zinc-900 hover:bg-zinc-800 text-white"
                          }`}
                        >
                          <span>Buy</span>
                          <ExternalLink className="h-3.5 w-3.5" />
                        </a>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Verified Web Search Sources */}
      {data.sources.length > 0 && (
        <section aria-label="Verified web sources" className="bg-white border border-zinc-200 rounded-2xl p-4 sm:p-5">
          <div className="flex items-center gap-2 text-xs font-semibold text-zinc-700 mb-3">
            <Globe className="h-4 w-4 text-zinc-500" />
            <span>Verified Web Pages Checked</span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {data.sources.map((src) => (
              <a
                key={src.uri}
                href={src.uri}
                target="_blank"
                rel="noopener noreferrer"
                className="min-h-[44px] px-3 py-2 rounded-xl border border-zinc-200/80 hover:border-zinc-300 hover:bg-zinc-50 flex items-center justify-between gap-2 text-xs transition-colors"
              >
                <span className="truncate font-medium text-zinc-700">{src.title}</span>
                <ExternalLink className="h-3.5 w-3.5 text-zinc-400 shrink-0" />
              </a>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
