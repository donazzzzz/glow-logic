import { Injectable } from "@angular/core";
import {
  ActiveFamily,
  AllergenCategory,
  BaseType,
} from "../models/product.model";

export interface InciParseResult {
  baseType: BaseType;
  actives: ActiveFamily[];
  allergens: AllergenCategory[];
  normalizedIngredients: string[];
  activeIngredients: Partial<Record<ActiveFamily, string[]>>;
  allergenIngredients: Partial<Record<AllergenCategory, string[]>>;
}

const ACTIVE_INGREDIENTS: Readonly<Record<ActiveFamily, readonly string[]>> = {
  retinoid: [
    "retinol",
    "retinal",
    "retinaldehyde",
    "retinyl palmitate",
    "retinyl propionate",
    "hydroxypinacolone retinoate",
    "adapalene",
    "tretinoin",
  ],
  aha_bha: [
    "glycolic acid",
    "lactic acid",
    "mandelic acid",
    "salicylic acid",
    "betaine salicylate",
    "gluconolactone",
    "lactobionic acid",
  ],
  vitamin_c: [
    "ascorbic acid",
    "l-ascorbic acid",
    "sodium ascorbyl phosphate",
    "magnesium ascorbyl phosphate",
    "ascorbyl glucoside",
    "ethyl ascorbic acid",
    "3-o-ethyl ascorbic acid",
    "tetrahexyldecyl ascorbate",
  ],
  benzoyl_peroxide: ["benzoyl peroxide"],
  copper_peptides: ["copper tripeptide-1", "bis(tripeptide-1) copper acetate"],
  niacinamide: ["niacinamide"],
  uv_filter: [
    "zinc oxide",
    "titanium dioxide",
    "avobenzone",
    "octinoxate",
    "octocrylene",
    "homosalate",
    "ethylhexyl methoxycinnamate",
    "bis-ethylhexyloxyphenol methoxyphenyl triazine",
  ],
};

const ALLERGEN_INGREDIENTS: Readonly<
  Record<AllergenCategory, readonly string[]>
> = {
  fragrance: [
    "parfum",
    "fragrance",
    "aroma",
    "linalool",
    "limonene",
    "citronellol",
    "geraniol",
    "eugenol",
    "coumarin",
    "hexyl cinnamal",
    "benzyl salicylate",
  ],
  essential_oils: [
    "lavandula angustifolia oil",
    "melaleuca alternifolia leaf oil",
    "citrus limon peel oil",
    "mentha piperita oil",
    "eucalyptus globulus leaf oil",
  ],
  drying_alcohol: [
    "alcohol denat.",
    "sd alcohol 40-b",
    "isopropyl alcohol",
    "ethanol",
  ],
  lanolin: ["lanolin", "lanolin alcohol", "acetylated lanolin"],
  talc: ["talc"],
};

const SILICONE_INGREDIENTS = [
  "dimethicone",
  "cyclopentasiloxane",
  "cyclohexasiloxane",
  "trisiloxane",
  "phenyl trimethicone",
  "polysilicone-11",
];

const OIL_INGREDIENTS = [
  "caprylic/capric triglyceride",
  "squalane",
  "helianthus annuus seed oil",
  "simmondsia chinensis seed oil",
  "isododecane",
  "ricinus communis seed oil",
];

const OIL_ESTER_INGREDIENTS = [
  "c12-15 alkyl benzoate",
  "coco-caprylate/caprate",
  "ethylhexyl palmitate",
  "isoamyl laurate",
  "isopropyl myristate",
  "isopropyl palmitate",
];

@Injectable({ providedIn: "root" })
export class InciParserService {
  parse(ingredientsRaw: string | null | undefined): InciParseResult {
    const ingredients = this.tokenize(ingredientsRaw);
    if (ingredients.length < 3) {
      return {
        baseType: "unknown",
        actives: [],
        allergens: [],
        normalizedIngredients: ingredients,
        activeIngredients: {},
        allergenIngredients: {},
      };
    }

    const activeIngredients = this.matchIngredientFamilies(
      ingredients,
      ACTIVE_INGREDIENTS,
    );
    const allergenIngredients = this.matchIngredientFamilies(
      ingredients,
      ALLERGEN_INGREDIENTS,
    );

    return {
      baseType: this.inferBase(ingredients),
      actives: Object.keys(activeIngredients) as ActiveFamily[],
      allergens: Object.keys(allergenIngredients) as AllergenCategory[],
      normalizedIngredients: ingredients,
      activeIngredients,
      allergenIngredients,
    };
  }

  private tokenize(ingredientsRaw: string | null | undefined): string[] {
    if (!ingredientsRaw?.trim()) return [];

    return ingredientsRaw
      .split(/[;,]/)
      .map((ingredient) =>
        ingredient
          .toLowerCase()
          .replace(/bis\(tripeptide-1\)/g, "bis__tripeptide_1__")
          .replace(/\([^)]*\)/g, " ")
          .replace(/\b\d+(?:[.,]\d+)?\s*%/g, " ")
          .replace(/\s+/g, " ")
          .replace(/bis__tripeptide_1__/g, "bis(tripeptide-1)")
          .trim(),
      )
      .filter((ingredient) => /[a-z]{2,}/.test(ingredient));
  }

  private matchIngredientFamilies<Family extends string>(
    ingredients: readonly string[],
    familyIngredients: Readonly<Record<Family, readonly string[]>>,
  ): Partial<Record<Family, string[]>> {
    const matches: Partial<Record<Family, string[]>> = {};

    for (const [family, names] of Object.entries(familyIngredients) as [
      Family,
      readonly string[],
    ][]) {
      const found = ingredients.filter((ingredient) =>
        names.includes(ingredient),
      );
      if (found.length) matches[family] = found;
    }

    return matches;
  }

  private inferBase(ingredients: readonly string[]): BaseType {
    const topFive = ingredients.slice(0, 5);
    const topThree = topFive.slice(0, 3);
    const firstIngredient = topFive[0];
    const hasWaterInTopThree = topThree.some((ingredient) =>
      this.isWater(ingredient),
    );
    const siliconesInTopThree = topThree.filter((ingredient) =>
      this.isSilicone(ingredient),
    );
    const siliconesInTopFive = topFive.filter((ingredient) =>
      this.isSilicone(ingredient),
    );

    if (this.isWater(firstIngredient) && siliconesInTopThree.length === 0)
      return "water";
    if (
      siliconesInTopThree.length > 0 ||
      (!hasWaterInTopThree && siliconesInTopFive.length > 0)
    ) {
      return "silicone";
    }

    const oilIngredients = topFive.filter((ingredient) =>
      this.isOil(ingredient),
    );
    if (
      !hasWaterInTopThree &&
      (this.isOil(firstIngredient) || oilIngredients.length >= 2)
    ) {
      return "oil";
    }

    return "unknown";
  }

  private isWater(ingredient: string): boolean {
    return (
      ["aqua", "water", "eau"].includes(ingredient) ||
      /\b(?:flower|floral)\s+water\b|\bhydrosol\b/.test(ingredient)
    );
  }

  private isSilicone(ingredient: string): boolean {
    return (
      SILICONE_INGREDIENTS.some((silicone) => ingredient.includes(silicone)) ||
      /\b(?:siloxane|silicone)\b/.test(ingredient)
    );
  }

  private isOil(ingredient: string): boolean {
    return (
      OIL_INGREDIENTS.includes(ingredient) ||
      OIL_ESTER_INGREDIENTS.includes(ingredient) ||
      /\b(?:seed|fruit|kernel|flower|nut)\s+oil\b/.test(ingredient) ||
      /\b(?:butter|wax)\b/.test(ingredient)
    );
  }
}
