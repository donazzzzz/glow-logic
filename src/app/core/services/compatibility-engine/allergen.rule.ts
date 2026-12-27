import { CompatibilityWarning } from "../../models/compatibility.model";
import { AllergenCategory } from "../../models/product.model";
import { ParsedSlot } from "./parsed-slot";
import { createWarning, WarningSource } from "./warning";

const SOURCES = {
  fragrance: {
    label: "DermNet NZ - Fragrance allergy",
    url: "https://dermnetnz.org/topics/fragrance-allergy",
  },
  essentialOils: {
    label: "DermNet NZ - Allergic contact dermatitis to essential oils",
    url: "https://dermnetnz.org/topics/allergic-contact-dermatitis-to-essential-oils",
  },
  cosmeticReactions: {
    label: "DermNet NZ - Contact reactions to cosmetics",
    url: "https://dermnetnz.org/topics/contact-reactions-to-cosmetics",
  },
  lanolin: {
    label: "DermNet NZ - Contact reactions to lanolin",
    url: "https://dermnetnz.org/topics/contact-reactions-to-lanolin",
  },
  parabens: {
    label: "DermNet NZ - Contact allergy to parabens",
    url: "https://dermnetnz.org/topics/allergy-to-parabens",
  },
  sulfates: {
    label:
      "PubMed - Sodium lauryl sulfate-induced irritation in the human face",
    url: "https://pubmed.ncbi.nlm.nih.gov/16679819/",
  },
  propolis: {
    label: "DermNet NZ - Contact allergy to propolis",
    url: "https://dermnetnz.org/topics/contact-allergy-to-propolis",
  },
  dyes: {
    label: "DermNet NZ - Contact reactions to lipsticks and lip care products",
    url: "https://dermnetnz.org/topics/contact-reactions-to-lipsticks-and-other-lipcare-products",
  },
  metals: {
    label: "DermNet NZ - Baseline series of patch test allergens",
    url: "https://dermnetnz.org/topics/baseline-series-of-patch-test-allergens",
  },
  propyleneGlycol: {
    label: "DermNet NZ - Contact allergy to propylene glycol",
    url: "https://dermnetnz.org/topics/contact-allergy-to-propylene-glycol",
  },
  copper: {
    label: "PubMed - Copper hypersensitivity (Contact Dermatitis review)",
    url: "https://pubmed.ncbi.nlm.nih.gov/25098945/",
  },
} satisfies Record<string, WarningSource>;

const ALLERGEN_REFERENCES: Record<
  AllergenCategory,
  WarningSource & { title: string }
> = {
  fragrance: { ...SOURCES.fragrance, title: "Fragrance sensitivity match" },
  essential_oils: {
    ...SOURCES.essentialOils,
    title: "Essential oil sensitivity match",
  },
  drying_alcohol: {
    ...SOURCES.cosmeticReactions,
    title: "Drying alcohol sensitivity match",
  },
  lanolin: { ...SOURCES.lanolin, title: "Lanolin sensitivity match" },
  talc: {
    ...SOURCES.cosmeticReactions,
    title: "Cosmetic ingredient sensitivity match",
  },
  parabens: { ...SOURCES.parabens, title: "Paraben sensitivity match" },
  sulfates: { ...SOURCES.sulfates, title: "Sulfate sensitivity match" },
  bee_products: {
    ...SOURCES.propolis,
    title: "Propolis or bee product sensitivity match",
  },
  dyes: { ...SOURCES.dyes, title: "Dye sensitivity match" },
  metals: { ...SOURCES.metals, title: "Metal sensitivity match" },
  propylene_glycol: {
    ...SOURCES.propyleneGlycol,
    title: "Propylene glycol sensitivity match",
  },
};

/** Copper has its own source because the general metals source omits it. */
const COPPER_PATTERN = /\b(?:copper|cupric)\b|^ci 77400$/;

export function evaluateAllergenExclusions(
  slots: readonly Pick<ParsedSlot, "product" | "allergenIngredients">[],
  excludedAllergens: readonly AllergenCategory[],
): CompatibilityWarning[] {
  const warnings: CompatibilityWarning[] = [];
  for (const slot of slots) {
    for (const category of new Set(excludedAllergens)) {
      const matched = slot.allergenIngredients[category] ?? [];
      const isCopper = (ingredient: string) =>
        category === "metals" && COPPER_PATTERN.test(ingredient);
      const reference = ALLERGEN_REFERENCES[category];
      const id = `excluded-allergen-${category}-${slot.product.id}`;

      for (const { id: warningId, title, source, ingredients } of [
        {
          id,
          title: reference.title,
          source: reference,
          ingredients: matched.filter((item) => !isCopper(item)),
        },
        {
          id: `${id}-copper`,
          title: "Copper sensitivity match",
          source: SOURCES.copper,
          ingredients: matched.filter(isCopper),
        },
      ]) {
        if (!ingredients.length) continue;
        warnings.push(
          createWarning(
            warningId,
            "high",
            title,
            `Contains the selected sensitivity ingredient${ingredients.length === 1 ? "" : "s"}: ${ingredients.join(", ")}.`,
            [slot.product.id],
            source,
          ),
        );
      }
    }
  }
  return warnings;
}
