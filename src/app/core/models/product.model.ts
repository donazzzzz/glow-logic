export type BaseType = "water" | "silicone" | "oil" | "unknown";
export type ProductTier = "drugstore" | "high-end";

export type ProductDataSource =
  | "Open Beauty Facts (ODbL)"
  | "Makeup API"
  | "Official brand/manufacturer"
  | "Skinsort"
  | "Incidecoder"
  | "Manually added"
  | "User-entered (unverified)";

export type ActiveFamily =
  | "retinoid"
  | "aha_bha"
  | "vitamin_c"
  | "benzoyl_peroxide"
  | "copper_peptides"
  | "niacinamide"
  | "uv_filter";

export type AllergenCategory =
  "fragrance" | "essential_oils" | "drying_alcohol" | "lanolin" | "talc";

export interface Product {
  id: string;
  name: string;
  brand: string;
  category: string;
  routineStep?: string;
  tier?: ProductTier;
  baseType: BaseType;
  ingredientsRaw: string | null;
  dataSource: ProductDataSource;
  ingredientsSource?: ProductDataSource;
  sourceNotes?: string;
  detectedActives: ActiveFamily[];
  detectedAllergens: AllergenCategory[];
  paoMonths?: number | null;
  openedAt?: string | null;
  imageUrl?: string;
}

export interface ShelfItem {
  id: string;
  product: Product;
  addedAt: string;
  notes?: string;
}
