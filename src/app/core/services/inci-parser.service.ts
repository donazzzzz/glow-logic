import { Injectable } from "@angular/core";
import {
  ActiveFamily,
  AllergenCategory,
  BaseType,
} from "../models/product.model";
import { findActives } from "./inci-parser/active-rules";
import { findAllergens } from "./inci-parser/allergen-rules";
import { inferBase, isOil } from "./inci-parser/base-rules";
import { readIngredients } from "./inci-parser/ingredient-list";

export interface InciParseResult {
  baseType: BaseType;
  actives: ActiveFamily[];
  allergens: AllergenCategory[];
  normalizedIngredients: string[];
  activeIngredients: Partial<Record<ActiveFamily, string[]>>;
  allergenIngredients: Partial<Record<AllergenCategory, string[]>>;
}

@Injectable({ providedIn: "root" })
export class InciParserService {
  parse(ingredientsRaw: string | null | undefined): InciParseResult {
    const ingredients = readIngredients(ingredientsRaw);
    const normalizedIngredients = ingredients.map(({ name }) => name);
    if (ingredients.length < 3) {
      // Short lists are treated as incomplete, except a single pure oil such
      // as coconut oil: with an oil listed first, the base is oil either way.
      const isPureOil = ingredients.length === 1 && isOil(ingredients[0]);
      return {
        baseType: isPureOil ? "oil" : "unknown",
        actives: [],
        allergens: [],
        normalizedIngredients,
        activeIngredients: {},
        allergenIngredients: {},
      };
    }

    const activeIngredients = findActives(ingredients);
    const allergenIngredients = findAllergens(ingredients);

    return {
      baseType: inferBase(ingredients),
      actives: Object.keys(activeIngredients) as ActiveFamily[],
      allergens: Object.keys(allergenIngredients) as AllergenCategory[],
      normalizedIngredients,
      activeIngredients,
      allergenIngredients,
    };
  }
}
