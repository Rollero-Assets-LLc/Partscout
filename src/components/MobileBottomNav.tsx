import { Bookmark, CarFront, Search } from "lucide-react";
import type { AppTab } from "./TopBar.tsx";

interface MobileBottomNavProps {
  activeTab: AppTab;
  savedCount: number;
  garageCount: number;
  onSelectTab: (tab: AppTab) => void;
}

export function MobileBottomNav({
  activeTab,
  savedCount,
  garageCount,
  onSelectTab,
}: MobileBottomNavProps) {
  return (
    <nav
      aria-label="Primary mobile navigation"
      className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur-md border-t border-zinc-200 pb-safe"
    >
      <div className="grid grid-cols-3 h-14 items-center">
        <button
          type="button"
          onClick={() => onSelectTab("search")}
          className={`relative flex flex-col items-center justify-center min-h-[44px] h-full transition-colors ${
            activeTab === "search" ? "text-[#C2410C]" : "text-zinc-500 hover:text-zinc-900"
          }`}
        >
          {activeTab === "search" && (
            <span className="absolute top-0 inset-x-8 h-0.5 bg-[#C2410C] rounded-b" />
          )}
          <Search className="h-5 w-5" strokeWidth={activeTab === "search" ? 2.25 : 1.75} />
          <span className="mt-1 text-[11px] font-medium tracking-tight whitespace-nowrap">
            Search
          </span>
        </button>

        <button
          type="button"
          onClick={() => onSelectTab("garage")}
          className={`relative flex flex-col items-center justify-center min-h-[44px] h-full transition-colors ${
            activeTab === "garage" ? "text-[#C2410C]" : "text-zinc-500 hover:text-zinc-900"
          }`}
        >
          {activeTab === "garage" && (
            <span className="absolute top-0 inset-x-8 h-0.5 bg-[#C2410C] rounded-b" />
          )}
          <CarFront className="h-5 w-5" strokeWidth={activeTab === "garage" ? 2.25 : 1.75} />
          <span className="mt-1 text-[11px] font-medium tracking-tight whitespace-nowrap">
            Garage{garageCount > 0 ? ` (${garageCount})` : ""}
          </span>
        </button>

        <button
          type="button"
          onClick={() => onSelectTab("saved")}
          className={`relative flex flex-col items-center justify-center min-h-[44px] h-full transition-colors ${
            activeTab === "saved" ? "text-[#C2410C]" : "text-zinc-500 hover:text-zinc-900"
          }`}
        >
          {activeTab === "saved" && (
            <span className="absolute top-0 inset-x-8 h-0.5 bg-[#C2410C] rounded-b" />
          )}
          <Bookmark className="h-5 w-5" strokeWidth={activeTab === "saved" ? 2.25 : 1.75} />
          <span className="mt-1 text-[11px] font-medium tracking-tight whitespace-nowrap">
            Saved{savedCount > 0 ? ` (${savedCount})` : ""}
          </span>
        </button>
      </div>
    </nav>
  );
}
