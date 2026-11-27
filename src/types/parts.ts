export type PartConditionFilter = "all" | "oem" | "aftermarket";

export interface VehicleSearchInput {
  year: string;
  make: string;
  model: string;
  trim?: string;
  partQuery: string;
  conditionFilter: PartConditionFilter;
}

export interface PartSpecItem {
  label: string;
  value: string;
}

export interface InterchangeNumber {
  brand: string;
  partNumber: string;
}

export interface ManufacturerInfo {
  partName: string;
  partCategory: string;
  oemManufacturer: string;
  oemPartNumber: string;
  alternateOemNumbers: string[];
  fitmentNotes: string;
  interchangeNumbers: InterchangeNumber[];
  specs: PartSpecItem[];
}

export interface StoreOffer {
  id: string;
  storeName: string;
  brand: string;
  partNumber: string;
  partType: "OEM" | "Aftermarket" | "Performance";
  price: number;
  shippingCost: number;
  totalPrice: number;
  shippingText: string;
  availability: string;
  warranty: string;
  purchaseUrl: string;
  notes: string;
  isLowestPrice?: boolean;
}

export interface GroundingSource {
  title: string;
  uri: string;
}

export interface PartsSearchResponse {
  vehicleLabel: string;
  partQuery: string;
  searchedAt: string;
  summary: string;
  manufacturerInfo: ManufacturerInfo;
  offers: StoreOffer[];
  sources: GroundingSource[];
}

export interface GarageVehicle {
  id: string;
  year: string;
  make: string;
  model: string;
  trim?: string;
  nickname?: string;
  addedAt: string;
}

export interface SavedOfferItem {
  id: string;
  savedAt: string;
  vehicleLabel: string;
  partName: string;
  oemPartNumber: string;
  offer: StoreOffer;
}
