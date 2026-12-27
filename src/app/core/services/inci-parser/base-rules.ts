import { BaseType } from "../../models/product.model";
import { isActive } from "./active-rules";
import { isEssentialOil } from "./allergen-rules";
import { Ingredient } from "./ingredient-list";
import { matchingNames } from "./ingredient-matching";

// Resins such as trimethylsiloxysilicate count too. Polysilicone-15 does not,
// because it is a UV filter.
const SILICONE_PATTERN =
  /methicone|^dimethiconol(?: stearate)?$|silox(?:ane|y)|silsesquioxane|\bsilicone\b|^silicon oil$|polysilicone-(?:2|11)$/;

const WATER_PATTERN =
  /^(?:maris )?aqua$|^eau(?: de mer)?$|\b(?:water|hydrosol)$|^snail secretion filtrate$/;

/** Includes the French names on bilingual labels ("cire de candelilla"). */
const OIL_PATTERN =
  /\boil$|^(?:cire|huile) |\b(?:butter|wax|beeswax|cera)$|^cera (?:alba|microcristallina)$|\btriglycerides?$|^c\d+-\d+ (?:alkane|isoparaffin)$|^(?:hydrogenated )?poly(?:isobutene|butene|decene|\(c6-14 olefin\))$/;

/** Ethoxylated oils and waxes are water-soluble emulsifiers, not oil phase. */
const EMULSIFIER_PATTERN = /\b(?:peg|ppg|polyglyceryl)-\d/;

/** Oil-phase hydrocarbons and esters whose names do not reveal their type. */
const OIL_INGREDIENTS = new Set([
  "behenyl behenate",
  "bis-diglyceryl polyacyladipate-2",
  "butyl stearate",
  "butylene glycol dicaprylate/dicaprate",
  "c12-15 alkyl benzoate",
  "ceresin",
  "cetearyl behenate",
  "cetearyl ethylhexanoate",
  "cetearyl isononanoate",
  "cetyl ethylhexanoate",
  "cetyl palmitate",
  "coco-caprylate",
  "coco-caprylate/caprate",
  "coconut alkanes",
  "decyl oleate",
  "dibutyl adipate",
  "dicaprylyl carbonate",
  "dicaprylyl ether",
  "diisopropyl adipate",
  "diisopropyl sebacate",
  "diisostearyl malate",
  "dimer dilinoleyl dimer dilinoleate",
  "ethylhexyl hydroxystearate",
  "ethylhexyl olivate",
  "ethylhexyl palmitate",
  "ethylhexyl stearate",
  "heptyl undecylenate",
  "hexyl laurate",
  "hydrogenated coco-glycerides",
  "hydrogenated didecene",
  "hydrogenated palm glycerides",
  "isoamyl laurate",
  "isocetyl stearate",
  "isocetyl stearoyl stearate",
  "isodecyl neopentanoate",
  "isododecane",
  "isoeicosane",
  "isohexadecane",
  "isononyl isononanoate",
  "isopropyl isostearate",
  "isopropyl myristate",
  "isopropyl palmitate",
  "isostearyl isostearate",
  "isostearyl neopentanoate",
  "isostearyl palmitate",
  "jojoba esters",
  "myristyl myristate",
  "neopentyl glycol dicaprylate/dicaprate",
  "neopentyl glycol diheptanoate",
  "octyldodecanol",
  "octyldodecyl neopentanoate",
  "octyldodecyl stearoyl stearate",
  "oleyl erucate",
  "ozokerite",
  "paraffin",
  "paraffinum liquidum",
  "pentaerythrityl tetraethylhexanoate",
  "pentaerythrityl tetraisostearate",
  "petrolatum",
  "phytosteryl/isostearyl/cetyl/stearyl/behenyl dimer dilinoleate",
  "phytosteryl/octyldodecyl lauroyl glutamate",
  "shea butter ethyl esters",
  "squalane",
  "squalene",
  "stearyl caprylate",
  "stearyl heptanoate",
  "stearyl stearate",
  "tribehenin",
  "tridecane",
  "tridecyl stearate",
  "tridecyl trimellitate",
  "triethylhexanoin",
  "triheptanoin",
  "trihydroxystearin",
  "triisodecyl trimellitate",
  "triisostearin",
  "triisostearyl citrate",
  "trimethylolpropane triisostearate",
  "trimyristin",
  "tristearin",
  "undecane",
]);

export function inferBase(ingredients: readonly Ingredient[]): BaseType {
  // Some labels list active ingredients before the rest of the formula, so
  // the base starts at the first ingredient that is not an active.
  const start = ingredients.findIndex((ingredient) => !isActive(ingredient));
  if (start < 0) return "unknown";

  const topFive = ingredients.slice(start, start + 5);
  const topThree = topFive.slice(0, 3);
  const firstIngredient = topFive[0];
  const hasWaterInTopThree = topThree.some((item) => isWater(item));
  const hasSiliconeInTopThree = topThree.some((item) => isSilicone(item));

  if (isWater(firstIngredient) && !hasSiliconeInTopThree) return "water";
  if (
    hasSiliconeInTopThree ||
    (!hasWaterInTopThree && topFive.some((item) => isSilicone(item)))
  ) {
    return "silicone";
  }

  const oilCount = topFive.filter((item) => isOil(item)).length;
  if (!hasWaterInTopThree && (isOil(firstIngredient) || oilCount >= 4)) {
    return "oil";
  }

  return "unknown";
}

function isWater(ingredient: Ingredient): boolean {
  return (
    matchingNames(ingredient, (name) => WATER_PATTERN.test(name)).length > 0
  );
}

function isSilicone({ name }: Ingredient): boolean {
  return SILICONE_PATTERN.test(name) && name !== "drometrizole trisiloxane";
}

export function isOil(ingredient: Ingredient): boolean {
  return (
    matchingNames(
      ingredient,
      (name) =>
        OIL_INGREDIENTS.has(name) ||
        (OIL_PATTERN.test(name) &&
          !EMULSIFIER_PATTERN.test(name) &&
          !isEssentialOil(name)),
    ).length > 0
  );
}
