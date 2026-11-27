import { useState } from "react";
import { CarFront, ChevronDown, ChevronUp, Plus, Search } from "lucide-react";
import { MODELS_BY_MAKE, POPULAR_MAKES, QUICK_PARTS, VEHICLE_YEARS } from "../data/vehicles.ts";
import type { GarageVehicle, PartConditionFilter, VehicleSearchInput } from "../types/parts.ts";

interface VehicleSearchFormProps {
  value: VehicleSearchInput;
  garageVehicles: GarageVehicle[];
  isLoading: boolean;
  onChange: (next: VehicleSearchInput) => void;
  onSubmit: (input: VehicleSearchInput) => void;
  onSaveToGarage: (vehicle: Omit<GarageVehicle, "id" | "addedAt">) => void;
}

export function VehicleSearchForm({
  value,
  garageVehicles,
  isLoading,
  onChange,
  onSubmit,
  onSaveToGarage,
}: VehicleSearchFormProps) {
  const [showAdvanced, setShowAdvanced] = useState(false);

  const modelSuggestions = MODELS_BY_MAKE[value.make] ?? [];
  const canSaveVehicle = Boolean(value.year && value.make.trim() && value.model.trim());

  const alreadyInGarage = garageVehicles.some(
    (v) =>
      v.year === value.year &&
      v.make.toLowerCase() === value.make.trim().toLowerCase() &&
      v.model.toLowerCase() === value.model.trim().toLowerCase()
  );

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSubmit(value);
  };

  const setField = <K extends keyof VehicleSearchInput>(key: K, fieldVal: VehicleSearchInput[K]) => {
    onChange({ ...value, [key]: fieldVal });
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="bg-white border border-zinc-200 rounded-2xl p-4 sm:p-6 shadow-xs"
    >
      {/* Garage Quick Switcher */}
      {garageVehicles.length > 0 && (
        <div className="mb-4 pb-4 border-b border-zinc-100">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-medium text-zinc-500">Saved vehicles</span>
          </div>
          <div className="flex items-center gap-2 overflow-x-auto pb-1">
            {garageVehicles.map((v) => {
              const isSelected =
                v.year === value.year &&
                v.make.toLowerCase() === value.make.trim().toLowerCase() &&
                v.model.toLowerCase() === value.model.trim().toLowerCase();
              return (
                <button
                  key={v.id}
                  type="button"
                  onClick={() =>
                    onChange({
                      ...value,
                      year: v.year,
                      make: v.make,
                      model: v.model,
                      trim: v.trim ?? "",
                    })
                  }
                  className={`min-h-[40px] px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 flex items-center gap-1.5 border transition-colors ${
                    isSelected
                      ? "bg-zinc-900 text-white border-zinc-900"
                      : "bg-zinc-50 text-zinc-700 border-zinc-200 hover:bg-zinc-100"
                  }`}
                >
                  <CarFront className="h-3.5 w-3.5 shrink-0" />
                  <span>
                    {v.year} {v.make} {v.model}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Primary Vehicle Inputs */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div>
          <label htmlFor="vehicle-year" className="block text-xs font-medium text-zinc-600 mb-1.5">
            Year
          </label>
          <select
            id="vehicle-year"
            value={value.year}
            onChange={(e) => setField("year", e.target.value)}
            required
            className="w-full h-12 rounded-xl border border-zinc-300 bg-[#F7F7F5] px-3 text-sm font-medium text-zinc-900 focus:bg-white focus:border-[#C2410C] focus:outline-none focus:ring-2 focus:ring-[#C2410C]/20 tabular-nums"
          >
            <option value="">Select year</option>
            {VEHICLE_YEARS.map((yr) => (
              <option key={yr} value={yr}>
                {yr}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="vehicle-make" className="block text-xs font-medium text-zinc-600 mb-1.5">
            Make
          </label>
          <input
            id="vehicle-make"
            list="popular-makes-list"
            type="text"
            value={value.make}
            onChange={(e) => setField("make", e.target.value)}
            placeholder="e.g. Honda"
            required
            className="w-full h-12 rounded-xl border border-zinc-300 bg-[#F7F7F5] px-3 text-sm font-medium text-zinc-900 placeholder:text-zinc-400 focus:bg-white focus:border-[#C2410C] focus:outline-none focus:ring-2 focus:ring-[#C2410C]/20"
          />
          <datalist id="popular-makes-list">
            {POPULAR_MAKES.map((mk) => (
              <option key={mk} value={mk} />
            ))}
          </datalist>
        </div>

        <div className="col-span-2 sm:col-span-2">
          <label htmlFor="vehicle-model" className="block text-xs font-medium text-zinc-600 mb-1.5">
            Model
          </label>
          <input
            id="vehicle-model"
            list="model-suggestions-list"
            type="text"
            value={value.model}
            onChange={(e) => setField("model", e.target.value)}
            placeholder="e.g. Civic, F-150, Camry"
            required
            className="w-full h-12 rounded-xl border border-zinc-300 bg-[#F7F7F5] px-3 text-sm font-medium text-zinc-900 placeholder:text-zinc-400 focus:bg-white focus:border-[#C2410C] focus:outline-none focus:ring-2 focus:ring-[#C2410C]/20"
          />
          <datalist id="model-suggestions-list">
            {modelSuggestions.map((md) => (
              <option key={md} value={md} />
            ))}
          </datalist>
        </div>
      </div>

      {/* Part Needed Input */}
      <div className="mt-3">
        <label htmlFor="part-query" className="block text-xs font-medium text-zinc-600 mb-1.5">
          Part Needed or Part Number
        </label>
        <div className="relative">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-zinc-400" />
          <input
            id="part-query"
            type="text"
            value={value.partQuery}
            onChange={(e) => setField("partQuery", e.target.value)}
            placeholder="e.g. Front Brake Pads, Alternator, 45022-TBA-A02"
            required
            className="w-full h-12 rounded-xl border border-zinc-300 bg-[#F7F7F5] pl-10 pr-4 text-sm font-medium text-zinc-900 placeholder:text-zinc-400 focus:bg-white focus:border-[#C2410C] focus:outline-none focus:ring-2 focus:ring-[#C2410C]/20"
          />
        </div>
      </div>

      {/* Quick Part Selector Buttons */}
      <div className="mt-3 flex items-center gap-1.5 overflow-x-auto pb-1">
        {QUICK_PARTS.slice(0, 6).map((part) => (
          <button
            key={part}
            type="button"
            onClick={() => setField("partQuery", part)}
            className={`min-h-[36px] px-2.5 py-1 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 border transition-colors ${
              value.partQuery.toLowerCase() === part.toLowerCase()
                ? "bg-zinc-900 text-white border-zinc-900"
                : "bg-white text-zinc-600 border-zinc-200 hover:bg-zinc-50 hover:text-zinc-900"
            }`}
          >
            {part}
          </button>
        ))}
      </div>

      {/* Optional Trim / Condition Filter Toggle */}
      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-zinc-100">
        <button
          type="button"
          onClick={() => setShowAdvanced((prev) => !prev)}
          className="min-h-[40px] inline-flex items-center gap-1.5 text-xs font-medium text-zinc-600 hover:text-zinc-900 transition-colors"
        >
          {showAdvanced ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
          <span>Trim, Engine & Part Type</span>
        </button>

        {canSaveVehicle && !alreadyInGarage && (
          <button
            type="button"
            onClick={() =>
              onSaveToGarage({
                year: value.year,
                make: value.make.trim(),
                model: value.model.trim(),
                trim: value.trim?.trim() || undefined,
              })
            }
            className="min-h-[40px] inline-flex items-center gap-1 text-xs font-medium text-[#C2410C] hover:text-[#9A3412] transition-colors"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>Save to Garage</span>
          </button>
        )}
      </div>

      {showAdvanced && (
        <div className="mt-3 grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
          <div>
            <label htmlFor="vehicle-trim" className="block text-xs font-medium text-zinc-600 mb-1.5">
              Trim or Engine (Optional)
            </label>
            <input
              id="vehicle-trim"
              type="text"
              value={value.trim ?? ""}
              onChange={(e) => setField("trim", e.target.value)}
              placeholder="e.g. EX 1.5L Turbo, XLT 4WD"
              className="w-full h-11 rounded-xl border border-zinc-300 bg-[#F7F7F5] px-3 text-sm text-zinc-900 placeholder:text-zinc-400 focus:bg-white focus:border-[#C2410C] focus:outline-none"
            />
          </div>

          <div>
            <span className="block text-xs font-medium text-zinc-600 mb-1.5">
              Part Preference
            </span>
            <div className="grid grid-cols-3 gap-1 p-1 bg-zinc-100 rounded-xl h-11">
              {(
                [
                  { id: "all", label: "All Stores" },
                  { id: "oem", label: "OEM" },
                  { id: "aftermarket", label: "Value" },
                ] as Array<{ id: PartConditionFilter; label: string }>
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setField("conditionFilter", opt.id)}
                  className={`rounded-lg text-xs font-medium transition-colors whitespace-nowrap ${
                    value.conditionFilter === opt.id
                      ? "bg-white text-zinc-900 shadow-xs"
                      : "text-zinc-600 hover:text-zinc-900"
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Primary Submit Action */}
      <div className="mt-4">
        <button
          type="submit"
          disabled={isLoading}
          className="w-full h-12 rounded-xl bg-[#C2410C] hover:bg-[#9A3412] disabled:bg-zinc-300 disabled:text-zinc-500 text-white font-semibold text-sm flex items-center justify-center gap-2 transition-colors active:scale-[0.99] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-[#C2410C]"
        >
          {isLoading ? (
            <>
              <span className="h-4 w-4 border-2 border-white/40 border-t-white rounded-full animate-spin" />
              <span>Searching Auto Parts Stores...</span>
            </>
          ) : (
            <>
              <Search className="h-4 w-4" />
              <span>Find Cheapest Part</span>
            </>
          )}
        </button>
      </div>
    </form>
  );
}
