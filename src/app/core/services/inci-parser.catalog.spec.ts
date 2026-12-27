import seed from "../../../../supabase/seed/products.json";
import { InciParserService } from "./inci-parser.service";

/**
 * Runs the parser over every catalog product and prints a short report. The
 * limits are the current counts, so the tests fail if the parser gets worse.
 * Lower them when it gets better.
 */
const MAX_UNKNOWN_BASES = 21;
const MAX_UNKNOWN_INGREDIENTS = 883;

/** An unknown ingredient in this many products has to be looked at. */
const COMMON = 10;

/**
 * Common ingredients that are unknown on purpose: none of the rules need them.
 * Grouped by what they do, mostly based on their functions in CosIng.
 */
const NO_RULE_NEEDED: Readonly<Record<string, readonly string[]>> = {
  "moisture and skin conditioning": [
    "1,2-hexanediol",
    "adenosine",
    "allantoin",
    "butylene glycol",
    "camellia sinensis leaf extract",
    "caprylyl glycol",
    "centella asiatica extract",
    "ceramide ap",
    "ceramide eop",
    "ceramide np",
    "cholesterol",
    "ethylhexylglycerin",
    "glycerin",
    "hexylene glycol",
    "hyaluronic acid",
    "hydrolyzed hyaluronic acid",
    "panthenol",
    "pentylene glycol",
    "phytosphingosine",
    "propanediol",
    "sodium hyaluronate",
    "sorbitol",
  ],
  "preservatives and antioxidants": [
    // A vitamin C ester, but used in small amounts to protect the oils.
    "ascorbyl palmitate",
    "benzyl alcohol",
    "bht",
    "chlorphenesin",
    "hydroxyacetophenone",
    "pentaerythrityl tetra-di-t-butyl hydroxyhydrocinnamate",
    "phenoxyethanol",
    "potassium sorbate",
    "sodium benzoate",
    "sodium dehydroacetate",
    "sorbic acid",
    "tocopherol",
    "tocopheryl acetate",
  ],
  "pH and stability": [
    // An AHA on paper, but in these amounts it only sets the pH.
    "citric acid",
    "disodium edta",
    "sodium citrate",
    "sodium hydroxide",
    "sodium phytate",
    "tetrasodium edta",
    "trisodium ethylenediamine disuccinate",
    "tromethamine",
  ],
  "emulsifiers and fatty alcohols": [
    "cetearyl alcohol",
    "cetyl alcohol",
    "glyceryl caprylate",
    "glyceryl stearate",
    "hydrogenated lecithin",
    "lecithin",
    "polyhydroxystearic acid",
    "polysorbate 20",
    "sodium lauroyl lactylate",
    "sorbitan isostearate",
    "sorbitan sesquioleate",
    "stearic acid",
  ],
  "thickeners and fillers": [
    "acrylates/c10-30 alkyl acrylate crosspolymer",
    "carbomer",
    "disteardimonium hectorite",
    "hydroxyethyl acrylate/sodium acryloyldimethyl taurate copolymer",
    "hydroxyethylcellulose",
    "magnesium sulfate",
    "maltodextrin",
    "propylene carbonate",
    "sodium chloride",
    "xanthan gum",
  ],
  "pigments and powders": [
    "alumina",
    "aluminum hydroxide",
    "ci 77491",
    "ci 77492",
    "ci 77499",
    "ci 77499 / iron oxides",
    "ci 77891",
    "ci 77891 / titanium dioxide",
    "iron oxides",
    "kaolin",
    "mica",
    "silica",
    "synthetic fluorphlogopite",
    "tin oxide",
    // Coats the pigments so they mix with oils. It is not a silicone.
    "triethoxycaprylylsilane",
  ],
};

describe("InciParserService with the whole catalog", () => {
  const parser = new InciParserService();
  const products = seed.map(({ brand, name, routineStep, ingredientsRaw }) => ({
    label: `${brand} ${name} (${routineStep})`,
    ...parser.parse(ingredientsRaw),
  }));
  const unknownBases = products
    .filter(({ baseType }) => baseType === "unknown")
    .map(({ label }) => label);

  /** How many products contain each ingredient. */
  const productCounts = new Map<string, number>();
  for (const { normalizedIngredients } of products) {
    for (const name of new Set(normalizedIngredients)) {
      productCounts.set(name, (productCounts.get(name) ?? 0) + 1);
    }
  }
  const unknownIngredients = [...productCounts]
    .filter(([name]) => !isKnown(name))
    .sort(([, a], [, b]) => b - a);
  const noRuleNeeded = Object.values(NO_RULE_NEEDED).flat();
  const notLookedAt = unknownIngredients.filter(
    ([name]) => !noRuleNeeded.includes(name),
  );

  /** Known means the parser uses it: as a base, an active or an allergen. */
  function isKnown(ingredient: string): boolean {
    // Listed first, a water, silicone or oil decides the base. The other two
    // are made up, because the parser ignores lists of fewer than three.
    const result = parser.parse(`${ingredient}, filler one, filler two`);
    return (
      result.baseType !== "unknown" ||
      result.actives.length > 0 ||
      result.allergens.length > 0
    );
  }

  it("tells known and unknown ingredients apart", () => {
    const known = ["aqua", "dimethicone", "squalane", "retinol", "parfum"];
    expect(known.filter((name) => !isKnown(name))).toEqual([]);
    expect(isKnown("glycerin")).toBe(false);
  });

  it("reads an ingredient list for all 234 products", () => {
    expect(products).toHaveLength(234);
    expect(
      products
        .filter(({ normalizedIngredients }) => !normalizedIngredients.length)
        .map(({ label }) => label),
    ).toEqual([]);
  });

  it("does not leave more products without a base", () => {
    const count = (base: string) =>
      products.filter(({ baseType }) => baseType === base).length;
    console.info(
      `Base of ${products.length} products: ${count("water")} water, ` +
        `${count("silicone")} silicone, ${count("oil")} oil, ` +
        `${unknownBases.length} unknown:\n- ${unknownBases.join("\n- ")}`,
    );

    expect(unknownBases.length).toBeLessThanOrEqual(MAX_UNKNOWN_BASES);
  });

  it("does not leave more ingredients unknown", () => {
    const mostCommon = notLookedAt
      .slice(0, 30)
      .map(([name, count]) => `${name} (${count})`);
    console.info(
      `Unknown ingredients: ${unknownIngredients.length} of ` +
        `${productCounts.size} names. ${noRuleNeeded.length} common ones ` +
        `need no rule. Most common of the rest, with the number of ` +
        `products:\n${mostCommon.join(", ")}`,
    );

    expect(unknownIngredients.length).toBeLessThanOrEqual(
      MAX_UNKNOWN_INGREDIENTS,
    );
  });

  it("has a reason for every common ingredient that is unknown", () => {
    expect(notLookedAt.filter(([, count]) => count >= COMMON)).toEqual([]);
    expect(noRuleNeeded.filter(isKnown)).toEqual([]);
  });
});
