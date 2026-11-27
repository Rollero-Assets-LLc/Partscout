import { useState } from "react";
import { CarFront, Plus, Search, Trash2 } from "lucide-react";
import { MODELS_BY_MAKE, POPULAR_MAKES, VEHICLE_YEARS } from "../data/vehicles.ts";
import type { GarageVehicle } from "../types/parts.ts";

interface GarageViewProps {
  vehicles: GarageVehicle[];
  onAddVehicle: (vehicle: Omit<GarageVehicle, "id" | "addedAt">) => void;
  onRemoveVehicle: (id: string) => void;
  onSearchWithVehicle: (vehicle: GarageVehicle) => void;
}

export function GarageView({
  vehicles,
  onAddVehicle,
  onRemoveVehicle,
  onSearchWithVehicle,
}: GarageViewProps) {
  const [year, setYear] = useState("2020");
  const [make, setMake] = useState("");
  const [model, setModel] = useState("");
  const [trim, setTrim] = useState("");

  const modelSuggestions = MODELS_BY_MAKE[make] ?? [];

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!year || !make.trim() || !model.trim()) return;
    onAddVehicle({
      year,
      make: make.trim(),
      model: model.trim(),
      trim: trim.trim() || undefined,
    });
    setMake("");
    setModel("");
    setTrim("");
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold text-zinc-900">My Garage</h1>
        <p className="mt-1 text-sm text-zinc-600">
          Save your vehicles so you can look up parts and OEM numbers in one tap.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <form
          onSubmit={handleAdd}
          className="lg:col-span-5 bg-white border border-zinc-200 rounded-2xl p-5 shadow-xs space-y-3"
        >
          <h2 className="font-display text-base font-bold text-zinc-900">Add a Vehicle</h2>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="garage-year" className="block text-xs font-medium text-zinc-600 mb-1">
                Year
              </label>
              <select
                id="garage-year"
                value={year}
                onChange={(e) => setYear(e.target.value)}
                required
                className="w-full h-11 rounded-xl border border-zinc-300 bg-[#F7F7F5] px-3 text-sm font-medium text-zinc-900 focus:bg-white focus:border-[#C2410C] focus:outline-none tabular-nums"
              >
                {VEHICLE_YEARS.map((y) => (
                  <option key={y} value={y}>
                    {y}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="garage-make" className="block text-xs font-medium text-zinc-600 mb-1">
                Make
              </label>
              <input
                id="garage-make"
                list="garage-makes-list"
                type="text"
                value={make}
                onChange={(e) => setMake(e.target.value)}
                placeholder="Toyota"
                required
                className="w-full h-11 rounded-xl border border-zinc-300 bg-[#F7F7F5] px-3 text-sm font-medium text-zinc-900 focus:bg-white focus:border-[#C2410C] focus:outline-none"
              />
              <datalist id="garage-makes-list">
                {POPULAR_MAKES.map((m) => (
                  <option key={m} value={m} />
                ))}
              </datalist>
            </div>
          </div>

          <div>
            <label htmlFor="garage-model" className="block text-xs font-medium text-zinc-600 mb-1">
              Model
            </label>
            <input
              id="garage-model"
              list="garage-models-list"
              type="text"
              value={model}
              onChange={(e) => setModel(e.target.value)}
              placeholder="Camry"
              required
              className="w-full h-11 rounded-xl border border-zinc-300 bg-[#F7F7F5] px-3 text-sm font-medium text-zinc-900 focus:bg-white focus:border-[#C2410C] focus:outline-none"
            />
            <datalist id="garage-models-list">
              {modelSuggestions.map((md) => (
                <option key={md} value={md} />
              ))}
            </datalist>
          </div>

          <div>
            <label htmlFor="garage-trim" className="block text-xs font-medium text-zinc-600 mb-1">
              Trim / Engine (Optional)
            </label>
            <input
              id="garage-trim"
              type="text"
              value={trim}
              onChange={(e) => setTrim(e.target.value)}
              placeholder="e.g. SE 2.5L 4-Cyl"
              className="w-full h-11 rounded-xl border border-zinc-300 bg-[#F7F7F5] px-3 text-sm text-zinc-900 focus:bg-white focus:border-[#C2410C] focus:outline-none"
            />
          </div>

          <button
            type="submit"
            className="w-full min-h-[44px] rounded-xl bg-zinc-900 hover:bg-zinc-800 text-white text-sm font-semibold flex items-center justify-center gap-2 transition-colors"
          >
            <Plus className="h-4 w-4" />
            <span>Add Vehicle</span>
          </button>
        </form>

        <div className="lg:col-span-7 space-y-3">
          {vehicles.length === 0 ? (
            <div className="bg-white border border-zinc-200 rounded-2xl p-8 text-center">
              <CarFront className="mx-auto h-8 w-8 text-zinc-400" strokeWidth={1.6} />
              <p className="mt-3 text-sm font-semibold text-zinc-900">Your garage is empty</p>
              <p className="mt-1 text-xs text-zinc-500">
                Add your car or truck to switch vehicles quickly during parts searches.
              </p>
            </div>
          ) : (
            vehicles.map((v) => (
              <div
                key={v.id}
                className="bg-white border border-zinc-200 rounded-2xl p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-xs"
              >
                <div className="flex items-start gap-3.5">
                  <div className="h-10 w-10 rounded-xl bg-zinc-100 flex items-center justify-center shrink-0 text-zinc-700">
                    <CarFront className="h-5 w-5" />
                  </div>
                  <div>
                    <h3 className="font-display text-base font-bold text-zinc-900 tabular-nums">
                      {v.year} {v.make} {v.model}
                    </h3>
                    <p className="text-xs text-zinc-500">
                      {v.trim ? v.trim : "Standard trim"}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => onSearchWithVehicle(v)}
                    className="flex-1 sm:flex-initial min-h-[44px] px-4 py-2 rounded-xl bg-[#C2410C] hover:bg-[#9A3412] text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors"
                  >
                    <Search className="h-3.5 w-3.5" />
                    <span>Find Parts</span>
                  </button>
                  <button
                    type="button"
                    aria-label={`Remove ${v.year} ${v.make} ${v.model}`}
                    onClick={() => onRemoveVehicle(v.id)}
                    className="min-h-[44px] min-w-[44px] rounded-xl border border-zinc-200 text-zinc-500 hover:text-red-700 hover:border-red-200 flex items-center justify-center transition-colors"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
