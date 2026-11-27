export type AppTab = "search" | "garage" | "saved";

interface TopBarProps {
  activeTab: AppTab;
  savedCount: number;
  garageCount: number;
  onSelectTab: (tab: AppTab) => void;
  onQuickReset: () => void;
}

export function TopBar({
  activeTab,
  savedCount,
  garageCount,
  onSelectTab,
  onQuickReset,
}: TopBarProps) {
  return (
    <header className="w-full border-b border-zinc-200 bg-white md:sticky md:top-0 md:z-30">
      <div className="mx-auto flex h-14 max-w-7xl items-center justify-between gap-8 px-4 sm:px-6 lg:px-8">
        {/* Zone 1: Single-element brand wordmark */}
        <button
          type="button"
          onClick={() => {
            onSelectTab("search");
            onQuickReset();
          }}
          className="font-display text-lg font-bold tracking-tight text-zinc-900 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C2410C] rounded-md px-1 -ml-1 min-h-[44px] flex items-center"
        >
          PartScout
        </button>

        {/* Zone 2: Clean single-line navigation links (desktop/tablet) */}
        <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-zinc-600">
          <button
            type="button"
            onClick={() => onSelectTab("search")}
            className={`min-h-[44px] whitespace-nowrap shrink-0 border-b-2 transition-colors flex items-center ${
              activeTab === "search"
                ? "border-[#C2410C] text-zinc-900 font-semibold"
                : "border-transparent hover:text-zinc-900 hover:border-zinc-300"
            }`}
          >
            Parts Finder
          </button>
          <button
            type="button"
            onClick={() => onSelectTab("garage")}
            className={`min-h-[44px] whitespace-nowrap shrink-0 border-b-2 transition-colors flex items-center ${
              activeTab === "garage"
                ? "border-[#C2410C] text-zinc-900 font-semibold"
                : "border-transparent hover:text-zinc-900 hover:border-zinc-300"
            }`}
          >
            My Garage ({garageCount})
          </button>
          <button
            type="button"
            onClick={() => onSelectTab("saved")}
            className={`min-h-[44px] whitespace-nowrap shrink-0 border-b-2 transition-colors flex items-center ${
              activeTab === "saved"
                ? "border-[#C2410C] text-zinc-900 font-semibold"
                : "border-transparent hover:text-zinc-900 hover:border-zinc-300"
            }`}
          >
            Saved Offers ({savedCount})
          </button>
        </nav>

        {/* Zone 3: Single primary action */}
        <div className="flex items-center shrink-0">
          <button
            type="button"
            onClick={() => {
              onSelectTab("search");
              onQuickReset();
            }}
            className="min-h-[40px] px-4 py-2 text-xs font-semibold text-white bg-zinc-900 rounded-lg hover:bg-zinc-800 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C2410C]"
          >
            New Search
          </button>
        </div>
      </div>
    </header>
  );
}
