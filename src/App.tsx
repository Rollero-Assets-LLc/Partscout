import { useEffect, useMemo, useState } from "react";
import { AlertCircle, ArrowUpRight, History, RotateCcw } from "lucide-react";
import { GarageView } from "./components/GarageView.tsx";
import { MobileBottomNav } from "./components/MobileBottomNav.tsx";
import { PartImage } from "./components/PartImage.tsx";
import { ResultsView } from "./components/ResultsView.tsx";
import { SavedOffersView } from "./components/SavedOffersView.tsx";
import { TopBar, type AppTab } from "./components/TopBar.tsx";
import { VehicleSearchForm } from "./components/VehicleSearchForm.tsx";
import { FEATURED_PRESETS } from "./data/vehicles.ts";
import type {
  GarageVehicle,
  PartsSearchResponse,
  SavedOfferItem,
  StoreOffer,
  VehicleSearchInput,
} from "./types/parts.ts";

const GARAGE_STORAGE_KEY = "partscout_garage_v1";
const SAVED_OFFERS_STORAGE_KEY = "partscout_saved_offers_v1";
const RECENT_SEARCHES_STORAGE_KEY = "partscout_recent_searches_v1";

const DEFAULT_FORM: VehicleSearchInput = {
  year: "2019",
  make: "Honda",
  model: "Civic",
  trim: "",
  partQuery: "",
  conditionFilter: "all",
};

function readStorage<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export default function App() {
  const [activeTab, setActiveTab] = useState<AppTab>("search");
  const [searchInput, setSearchInput] = useState<VehicleSearchInput>(DEFAULT_FORM);
  const [results, setResults] = useState<PartsSearchResponse | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const [garageVehicles, setGarageVehicles] = useState<GarageVehicle[]>(() =>
    readStorage<GarageVehicle[]>(GARAGE_STORAGE_KEY, [])
  );
  const [savedOffers, setSavedOffers] = useState<SavedOfferItem[]>(() =>
    readStorage<SavedOfferItem[]>(SAVED_OFFERS_STORAGE_KEY, [])
  );
  const [recentSearches, setRecentSearches] = useState<VehicleSearchInput[]>(() =>
    readStorage<VehicleSearchInput[]>(RECENT_SEARCHES_STORAGE_KEY, [])
  );

  useEffect(() => {
    try {
      window.localStorage.setItem(GARAGE_STORAGE_KEY, JSON.stringify(garageVehicles));
    } catch {
      // Ignore storage quota errors
    }
  }, [garageVehicles]);

  useEffect(() => {
    try {
      window.localStorage.setItem(SAVED_OFFERS_STORAGE_KEY, JSON.stringify(savedOffers));
    } catch {
      // Ignore storage quota errors
    }
  }, [savedOffers]);

  useEffect(() => {
    try {
      window.localStorage.setItem(RECENT_SEARCHES_STORAGE_KEY, JSON.stringify(recentSearches));
    } catch {
      // Ignore storage quota errors
    }
  }, [recentSearches]);

  const savedOfferIds = useMemo(
    () => new Set(savedOffers.map((item) => item.id)),
    [savedOffers]
  );

  const runSearch = async (input: VehicleSearchInput) => {
    const cleanInput: VehicleSearchInput = {
      year: input.year.trim(),
      make: input.make.trim(),
      model: input.model.trim(),
      trim: input.trim?.trim() || "",
      partQuery: input.partQuery.trim(),
      conditionFilter: input.conditionFilter,
    };

    if (!cleanInput.year || !cleanInput.make || !cleanInput.model || !cleanInput.partQuery) {
      setErrorMessage("Enter your vehicle year, make, model, and the part you need.");
      return;
    }

    setSearchInput(cleanInput);
    setActiveTab("search");
    setIsLoading(true);
    setErrorMessage(null);

    try {
      const res = await fetch("/api/search-parts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(cleanInput),
      });

      const payload = (await res.json()) as PartsSearchResponse & { error?: string };

      if (!res.ok) {
        throw new Error(payload.error || "Unable to complete parts search.");
      }

      setResults(payload);
      setRecentSearches((prev) => {
        const keyOf = (item: VehicleSearchInput) =>
          `${item.year}|${item.make.toLowerCase()}|${item.model.toLowerCase()}|${item.partQuery.toLowerCase()}`;
        const nextKey = keyOf(cleanInput);
        const filtered = prev.filter((item) => keyOf(item) !== nextKey);
        return [cleanInput, ...filtered].slice(0, 5);
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Failed to search auto parts stores.";
      setErrorMessage(msg);
    } finally {
      setIsLoading(false);
    }
  };

  const handleAddVehicle = (vehicle: Omit<GarageVehicle, "id" | "addedAt">) => {
    const exists = garageVehicles.some(
      (v) =>
        v.year === vehicle.year &&
        v.make.toLowerCase() === vehicle.make.toLowerCase() &&
        v.model.toLowerCase() === vehicle.model.toLowerCase()
    );
    if (exists) return;

    const created: GarageVehicle = {
      ...vehicle,
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      addedAt: new Date().toISOString(),
    };
    setGarageVehicles((prev) => [created, ...prev]);
  };

  const handleRemoveVehicle = (id: string) => {
    setGarageVehicles((prev) => prev.filter((v) => v.id !== id));
  };

  const handleToggleSaveOffer = (offer: StoreOffer, data: PartsSearchResponse) => {
    const id = `${data.vehicleLabel}::${offer.storeName}::${offer.partNumber}`;
    setSavedOffers((prev) => {
      if (prev.some((item) => item.id === id)) {
        return prev.filter((item) => item.id !== id);
      }
      const nextItem: SavedOfferItem = {
        id,
        savedAt: new Date().toISOString(),
        vehicleLabel: data.vehicleLabel,
        partName: data.manufacturerInfo.partName,
        oemPartNumber: data.manufacturerInfo.oemPartNumber,
        offer,
      };
      return [nextItem, ...prev];
    });
  };

  const handleRemoveSavedOffer = (id: string) => {
    setSavedOffers((prev) => prev.filter((item) => item.id !== id));
  };

  const handleQuickReset = () => {
    setResults(null);
    setErrorMessage(null);
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F7F7F5] text-zinc-900">
      <TopBar
        activeTab={activeTab}
        savedCount={savedOffers.length}
        garageCount={garageVehicles.length}
        onSelectTab={setActiveTab}
        onQuickReset={handleQuickReset}
      />

      <main className="flex-1 mx-auto w-full max-w-6xl px-4 sm:px-6 lg:px-8 pt-5 sm:pt-8 pb-24 md:pb-12">
        {activeTab === "search" && (
          <div className="space-y-6 sm:space-y-8">
            {/* Hero / Search Header */}
            <section className="space-y-4">
              <div className="max-w-2xl">
                <h1 className="font-display text-2xl sm:text-4xl font-bold tracking-tight text-zinc-900 text-balance">
                  Find the lowest auto part price across online stores.
                </h1>
                <p className="mt-2 text-sm sm:text-base text-zinc-600 leading-relaxed">
                  Enter your vehicle year, make, model, and part. PartScout searches major auto parts
                  retailers for the cheapest match, manufacturer OEM part numbers, and direct buy links.
                </p>
              </div>

              <VehicleSearchForm
                value={searchInput}
                garageVehicles={garageVehicles}
                isLoading={isLoading}
                onChange={setSearchInput}
                onSubmit={runSearch}
                onSaveToGarage={handleAddVehicle}
              />
            </section>

            {/* Error Alert */}
            {errorMessage && (
              <div
                role="alert"
                className="bg-white border border-red-200 rounded-2xl p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div className="flex items-start gap-3">
                  <AlertCircle className="h-5 w-5 text-red-700 shrink-0 mt-0.5" />
                  <div>
                    <p className="text-sm font-semibold text-zinc-900">Search could not finish</p>
                    <p className="mt-0.5 text-xs sm:text-sm text-zinc-600">{errorMessage}</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => runSearch(searchInput)}
                  className="min-h-[40px] px-4 py-2 rounded-xl bg-zinc-900 text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 shrink-0 hover:bg-zinc-800 transition-colors"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  <span>Retry</span>
                </button>
              </div>
            )}

            {/* Loading Skeleton */}
            {isLoading && (
              <div aria-live="polite" className="space-y-4">
                <div className="bg-white border border-zinc-200 rounded-2xl p-5 sm:p-6">
                  <p className="text-xs font-medium text-zinc-500">
                    Searching RockAuto, AutoZone, O&apos;Reilly, Advance Auto, NAPA, Amazon, and OEM
                    stores for{" "}
                    <span className="text-zinc-900 font-semibold">
                      {searchInput.year} {searchInput.make} {searchInput.model} · {searchInput.partQuery}
                    </span>
                  </p>
                  <div className="mt-4 grid grid-cols-1 lg:grid-cols-12 gap-5 animate-pulse">
                    <div className="lg:col-span-7 h-44 rounded-xl bg-zinc-100" />
                    <div className="lg:col-span-5 h-44 rounded-xl bg-zinc-100" />
                  </div>
                </div>
              </div>
            )}

            {/* Search Results */}
            {!isLoading && results && (
              <ResultsView
                data={results}
                savedOfferIds={savedOfferIds}
                onToggleSaveOffer={handleToggleSaveOffer}
                onSearchInterchange={(partNum) =>
                  runSearch({
                    ...searchInput,
                    partQuery: partNum,
                  })
                }
              />
            )}

            {/* Discovery & Recent Searches when no results are open */}
            {!isLoading && !results && (
              <div className="space-y-8">
                {recentSearches.length > 0 && (
                  <section aria-label="Recent searches" className="space-y-3">
                    <div className="flex items-center gap-2 text-xs font-semibold text-zinc-600">
                      <History className="h-4 w-4 text-zinc-400" />
                      <span>Recent Searches</span>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {recentSearches.map((item, idx) => (
                        <button
                          key={`${item.year}-${item.make}-${item.model}-${item.partQuery}-${idx}`}
                          type="button"
                          onClick={() => runSearch(item)}
                          className="min-h-[40px] px-3.5 py-2 rounded-xl bg-white border border-zinc-200 hover:border-zinc-300 text-xs font-medium text-zinc-800 inline-flex items-center gap-2 transition-colors"
                        >
                          <span className="tabular-nums">
                            {item.year} {item.make} {item.model}
                          </span>
                          <span aria-hidden="true" className="text-zinc-300">·</span>
                          <span className="font-semibold text-[#C2410C]">{item.partQuery}</span>
                        </button>
                      ))}
                    </div>
                  </section>
                )}

                <section aria-label="Popular part searches" className="space-y-4">
                  <div>
                    <h2 className="font-display text-lg sm:text-xl font-bold text-zinc-900">
                      Popular Vehicle Part Comparisons
                    </h2>
                    <p className="mt-1 text-xs sm:text-sm text-zinc-600">
                      Tap a common repair below to run a live store price and OEM part lookup.
                    </p>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
                    {FEATURED_PRESETS.map((preset) => (
                      <button
                        key={preset.id}
                        type="button"
                        onClick={() => runSearch(preset.query)}
                        className="group text-left bg-white border border-zinc-200 rounded-2xl overflow-hidden shadow-xs hover:border-zinc-300 hover:-translate-y-0.5 transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C2410C]"
                      >
                        <div className="aspect-[4/3] w-full overflow-hidden bg-zinc-100">
                          <PartImage
                            src={preset.imageUrl}
                            alt={preset.imageAlt}
                            className="h-full w-full object-cover group-hover:scale-[1.02] transition-transform duration-200"
                          />
                        </div>
                        <div className="p-4">
                          <p className="text-xs font-medium text-zinc-500 tabular-nums">
                            {preset.subtitle}
                          </p>
                          <div className="mt-1 flex items-center justify-between gap-2">
                            <h3 className="font-display text-base font-bold text-zinc-900 truncate">
                              {preset.title}
                            </h3>
                            <ArrowUpRight className="h-4 w-4 text-zinc-400 group-hover:text-[#C2410C] shrink-0 transition-colors" />
                          </div>
                        </div>
                      </button>
                    ))}
                  </div>
                </section>
              </div>
            )}
          </div>
        )}

        {activeTab === "garage" && (
          <GarageView
            vehicles={garageVehicles}
            onAddVehicle={handleAddVehicle}
            onRemoveVehicle={handleRemoveVehicle}
            onSearchWithVehicle={(v) => {
              setSearchInput((prev) => ({
                ...prev,
                year: v.year,
                make: v.make,
                model: v.model,
                trim: v.trim ?? "",
              }));
              setResults(null);
              setErrorMessage(null);
              setActiveTab("search");
            }}
          />
        )}

        {activeTab === "saved" && (
          <SavedOffersView items={savedOffers} onRemoveItem={handleRemoveSavedOffer} />
        )}
      </main>

      <MobileBottomNav
        activeTab={activeTab}
        savedCount={savedOffers.length}
        garageCount={garageVehicles.length}
        onSelectTab={setActiveTab}
      />
    </div>
  );
}
