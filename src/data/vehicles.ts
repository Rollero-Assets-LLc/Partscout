import type { VehicleSearchInput } from "../types/parts.ts";

export const VEHICLE_YEARS: string[] = Array.from(
  { length: 2026 - 1990 + 1 },
  (_, idx) => String(2026 - idx)
);

export const POPULAR_MAKES: string[] = [
  "Toyota",
  "Honda",
  "Ford",
  "Chevrolet",
  "Nissan",
  "Jeep",
  "Subaru",
  "BMW",
  "Mercedes-Benz",
  "Hyundai",
  "Kia",
  "GMC",
  "Ram",
  "Volkswagen",
  "Mazda",
  "Dodge",
  "Lexus",
  "Audi",
  "Acura",
  "Volvo",
];

export const MODELS_BY_MAKE: Record<string, string[]> = {
  Toyota: ["Camry", "Corolla", "RAV4", "Tacoma", "Tundra", "Highlander", "4Runner", "Prius", "Sienna"],
  Honda: ["Civic", "Accord", "CR-V", "Pilot", "Odyssey", "HR-V", "Ridgeline", "Fit"],
  Ford: ["F-150", "Escape", "Explorer", "Mustang", "Bronco", "Edge", "Ranger", "Focus", "Fusion"],
  Chevrolet: ["Silverado 1500", "Equinox", "Malibu", "Tahoe", "Traverse", "Camaro", "Colorado", "Trax"],
  Nissan: ["Altima", "Rogue", "Sentra", "Frontier", "Pathfinder", "Maxima", "Murano"],
  Jeep: ["Wrangler", "Grand Cherokee", "Cherokee", "Compass", "Gladiator", "Renegade"],
  Subaru: ["Outback", "Forester", "Crosstrek", "Impreza", "WRX", "Legacy", "Ascent"],
  BMW: ["3 Series", "5 Series", "X3", "X5", "M3", "4 Series"],
  "Mercedes-Benz": ["C-Class", "E-Class", "GLC", "GLE", "Sprinter"],
  Hyundai: ["Elantra", "Sonata", "Tucson", "Santa Fe", "Kona", "Palisade"],
  Kia: ["Forte", "K5", "Sportage", "Sorento", "Telluride", "Soul"],
  GMC: ["Sierra 1500", "Terrain", "Acadia", "Yukon", "Canyon"],
  Ram: ["1500", "2500", "3500", "ProMaster"],
  Volkswagen: ["Jetta", "Golf", "GTI", "Tiguan", "Atlas", "Passat"],
  Mazda: ["Mazda3", "CX-5", "CX-30", "CX-9", "MX-5 Miata"],
  Dodge: ["Charger", "Challenger", "Durango", "Grand Caravan"],
  Lexus: ["RX 350", "ES 350", "IS 300", "NX 300", "GX 460"],
  Audi: ["A4", "A6", "Q5", "Q7", "A3"],
  Acura: ["TLX", "MDX", "RDX", "Integra"],
  Volvo: ["XC90", "XC60", "S60", "V60"],
};

export const QUICK_PARTS: string[] = [
  "Front Brake Pads",
  "Alternator",
  "Oil Filter",
  "Spark Plugs",
  "Car Battery",
  "Water Pump",
  "Air Filter",
  "Starter Motor",
  "Oxygen Sensor",
  "Wheel Bearing Hub",
];

export interface FeaturedSearchPreset {
  id: string;
  title: string;
  subtitle: string;
  imageUrl: string;
  imageAlt: string;
  query: VehicleSearchInput;
}

export const FEATURED_PRESETS: FeaturedSearchPreset[] = [
  {
    id: "civic-brakes",
    title: "Ceramic Brake Pads & Rotors",
    subtitle: "2019 Honda Civic EX",
    imageUrl: "/src/assets/images/part_brake_rotor_pads_1795760162161.jpg",
    imageAlt: "Ventilated automotive brake rotor and ceramic brake pads on a stone workbench",
    query: {
      year: "2019",
      make: "Honda",
      model: "Civic",
      trim: "EX 1.5L Turbo",
      partQuery: "Front Brake Pads",
      conditionFilter: "all",
    },
  },
  {
    id: "camry-alternator",
    title: "OEM & Reman Alternators",
    subtitle: "2018 Toyota Camry SE",
    imageUrl: "/src/assets/images/part_alternator_assembly_1795760162106.jpg",
    imageAlt: "Brushed aluminum automotive alternator assembly on a workshop surface",
    query: {
      year: "2018",
      make: "Toyota",
      model: "Camry",
      trim: "SE 2.5L",
      partQuery: "Alternator",
      conditionFilter: "all",
    },
  },
  {
    id: "f150-tuneup",
    title: "Iridium Spark Plugs & Oil Filters",
    subtitle: "2020 Ford F-150 XLT",
    imageUrl: "/src/assets/images/part_filter_sparkplugs_1795760162324.jpg",
    imageAlt: "Spin-on automotive oil filter and four iridium spark plugs",
    query: {
      year: "2020",
      make: "Ford",
      model: "F-150",
      trim: "XLT 3.5L EcoBoost",
      partQuery: "Spark Plugs",
      conditionFilter: "all",
    },
  },
];

export function buildStoreSearchFallbackUrl(storeName: string, query: string): string {
  const q = encodeURIComponent(query.trim());
  const normalized = storeName.toLowerCase();

  if (normalized.includes("autozone")) {
    return `https://www.autozone.com/searchresult?searchText=${q}`;
  }
  if (normalized.includes("o'reilly") || normalized.includes("oreilly")) {
    return `https://www.oreillyauto.com/search?q=${q}`;
  }
  if (normalized.includes("advance")) {
    return `https://shop.advanceautoparts.com/web/SearchResults?searchTerm=${q}`;
  }
  if (normalized.includes("rockauto")) {
    return `https://www.rockauto.com/en/partsearch/?partnum=${q}`;
  }
  if (normalized.includes("napa")) {
    return `https://www.napaonline.com/en/search?text=${q}`;
  }
  if (normalized.includes("amazon")) {
    return `https://www.amazon.com/s?k=${q}`;
  }
  if (normalized.includes("carparts")) {
    return `https://www.carparts.com/search?q=${q}`;
  }
  if (normalized.includes("summit")) {
    return `https://www.summitracing.com/search?SortBy=BestKeywordMatch&SortOrder=Ascending&keyword=${q}`;
  }
  return `https://www.google.com/search?q=${q}`;
}
