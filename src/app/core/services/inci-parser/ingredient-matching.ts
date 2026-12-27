import { Ingredient } from "./ingredient-list";

type IngredientTest = (name: string) => boolean;

/**
 * Finds which of an ingredient's label names pass the test. Labels often
 * give synonyms: "Aqua/Water", "Aroma / Flavor" or "Parfum
 * (Fragrance)". A slash without spaces can also be part of one name, such as
 * "Lactic Acid/Glycolic Acid Copolymer", so there every part has to pass.
 */
export function matchingNames(
  { name, bracketed }: Ingredient,
  test: IngredientTest,
): string[] {
  if (test(name)) return [name];

  const synonym = name.split(" / ").find(test);
  if (synonym) return [synonym];

  if (name.includes("/") && name.split("/").every((part) => test(part.trim())))
    return [name];

  return bracketed.filter(test);
}

/** Groups the matching ingredient names by family. Families without a match are left out. */
export function matchIngredientFamilies<Family extends string>(
  ingredients: readonly Ingredient[],
  familyIngredients: Readonly<Record<Family, readonly string[]>>,
  familyPatterns: Partial<Record<Family, RegExp>> = {},
): Partial<Record<Family, string[]>> {
  const matches: Partial<Record<Family, string[]>> = {};

  for (const [family, names] of Object.entries(familyIngredients) as [
    Family,
    readonly string[],
  ][]) {
    const pattern = familyPatterns[family];
    const found = ingredients.flatMap((ingredient) =>
      matchingNames(
        ingredient,
        (name) => names.includes(name) || (pattern?.test(name) ?? false),
      ),
    );
    if (found.length) matches[family] = [...new Set(found)];
  }

  return matches;
}
