import { ActiveFamily } from "../../models/product.model";
import { Ingredient } from "./ingredient-list";
import { matchingNames, matchIngredientFamilies } from "./ingredient-matching";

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
    "retinoic acid",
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
    "ascorbyl tetraisopalmitate",
  ],
  benzoyl_peroxide: ["benzoyl peroxide"],
  copper_peptides: ["copper tripeptide-1", "bis(tripeptide-1) copper acetate"],
  niacinamide: ["niacinamide"],
  uv_filter: [
    "zinc oxide",
    "titanium dioxide",
    "avobenzone",
    "butyl methoxydibenzoylmethane",
    "octinoxate",
    "octisalate",
    "ethylhexyl salicylate",
    "octocrylene",
    "homosalate",
    "ethylhexyl methoxycinnamate",
    "bis-ethylhexyloxyphenol methoxyphenyl triazine",
    "diethylamino hydroxybenzoyl hexyl benzoate",
    "diethylhexyl butamido triazone",
    "drometrizole trisiloxane",
    "ethylhexyl triazone",
    "benzophenone-4",
    "methoxypropylamino cyclohexenylidene ethoxyethylcyanoacetate",
    "methylene bis-benzotriazolyl tetramethylbutylphenol",
    "terephthalylidene dicamphor sulfonic acid",
    "phenylbenzimidazole sulfonic acid",
  ],
};

export function findActives(
  ingredients: readonly Ingredient[],
): Partial<Record<ActiveFamily, string[]>> {
  // Titanium dioxide and zinc oxide are also pigments. Labelled as a
  // colorant (CI 77891, CI 77947), they are not evidence of a UV filter.
  return matchIngredientFamilies(
    ingredients.filter(({ isColorant }) => !isColorant),
    ACTIVE_INGREDIENTS,
  );
}

export function isActive(ingredient: Ingredient): boolean {
  return (
    !ingredient.isColorant &&
    Object.values(ACTIVE_INGREDIENTS).some(
      (names) =>
        matchingNames(ingredient, (name) => names.includes(name)).length > 0,
    )
  );
}
