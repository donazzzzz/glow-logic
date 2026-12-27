import { AllergenCategory } from "../../models/product.model";
import { Ingredient } from "./ingredient-list";
import { matchIngredientFamilies } from "./ingredient-matching";

const ALLERGEN_INGREDIENTS: Readonly<
  Record<AllergenCategory, readonly string[]>
> = {
  fragrance: [
    "parfum",
    "fragrance",
    "natural fragrance",
    "perfume",
    "aroma",
    "alpha-isomethyl ionone",
    "amyl cinnamal",
    "benzyl benzoate",
    "cinnamyl alcohol",
    "citral",
    "farnesol",
    "hydroxycitronellal",
    "linalool",
    "limonene",
    "citronellol",
    "geraniol",
    "eugenol",
    "coumarin",
    "hexyl cinnamal",
    "benzyl salicylate",
    // Further allergens listed in Annex III, mostly by Regulation 2023/1545.
    // Benzyl alcohol is left out because it is mainly used as a preservative.
    "acetyl cedrene",
    "alpha-damascone",
    "alpha-terpinene",
    "amyl salicylate",
    "amylcinnamyl alcohol",
    "anethole",
    "anise alcohol",
    "benzaldehyde",
    "benzyl cinnamate",
    "beta-caryophyllene",
    "camphor",
    "carvone",
    "cinnamal",
    "dimethyl phenethyl acetate",
    "eugenyl acetate",
    "evernia furfuracea extract",
    "evernia prunastri extract",
    "geranial",
    "geranyl acetate",
    "hexadecanolactone",
    "hexamethylindanopyran",
    "isoeugenol",
    "isoeugenyl acetate",
    "linalyl acetate",
    "menthol",
    "methyl 2-octynoate",
    "methyl salicylate",
    "6-methyl coumarin",
    "neral",
    "pinene",
    "3-propylidenephthalide",
    "salicylaldehyde",
    "santalol",
    "sclareol",
    "terpineol",
    "terpinolene",
    "tetramethyl acetyloctahydronaphthalenes",
    "trimethylbenzenepropanol",
    "trimethylcyclopentenyl methylisopentenol",
    "vanillin",
    // Fragrance ingredients that are now banned in the EU.
    "butylphenyl methylpropional",
    "hydroxyisohexyl 3-cyclohexene carboxaldehyde",
  ],
  essential_oils: [
    "lavandula angustifolia oil",
    "melaleuca alternifolia leaf oil",
    "citrus limon peel oil",
    "mentha piperita oil",
    "eucalyptus globulus leaf oil",
  ],
  drying_alcohol: [
    "alcohol",
    "alcohol denat.",
    "sd alcohol 40-b",
    "isopropyl alcohol",
    "ethanol",
  ],
  lanolin: ["lanolin", "lanolin alcohol", "acetylated lanolin"],
  talc: ["talc"],
  parabens: [],
  sulfates: [],
  bee_products: [],
  dyes: ["carmine", "cochineal"],
  metals: [],
  propylene_glycol: ["propylene glycol", "1,2-propanediol"],
};

// Aromatic plants whose distilled or pressed oils are essential oils. Their
// seed oils are carrier oils, so those are excluded.
const ESSENTIAL_OIL_PATTERN =
  /^(?:aniba|anthemis|cananga|cedrus|cinnamomum|citrus|cymbopogon|eucalyptus|eugenia|foeniculum|jasminum|juniperus|laurus|lavandula|melaleuca|mentha|pelargonium|pinus|pogostemon|rosa damascena|rosa \w+ flower|rosmarinus|santalum|zingiber)\b(?!.*\bseed\b).*\boil(?:\/extract)?$/;

/** Families with too many label variants to list by name. */
const ALLERGEN_PATTERNS: Partial<Record<AllergenCategory, RegExp>> = {
  essential_oils: ESSENTIAL_OIL_PATTERN,
  drying_alcohol: /^sd alcohol \d+/,
  parabens:
    /parabens?$|^(?:sodium |potassium )?(?:methyl|ethyl|propyl|butyl|isobutyl|isopropyl|benzyl|phenyl) (?:p-|para)?hydroxybenzoate$/,
  // Cleansing agents only. Mineral salts such as magnesium sulfate and
  // conditioners such as behentrimonium methosulfate are not included.
  sulfates:
    /\b(?:lauryl|laureth(?:-\d+)?|coco|cocoyl|cetearyl|cetyl|decyl|myreth|myristyl|octyl|oleyl|pareth(?:-\d+)?|stearyl|trideceth(?:-\d+)?)[ -]sul(?:f|ph)ate$/,
  bee_products:
    /^(?!synthetic ).*(?:\bpropolis\b|\bhoney\b|\broyal ?jelly\b|\bbeeswax\b|\bbee (?:venom|pollen)\b)|^mel(?: extract)?$|^cera (?:alba|flava)$|^apis mellifera\b/,
  // Colour Index numbers starting with 77 are mineral pigments, not dyes.
  dyes: /^ci (?!77)\d{5}(?::\d)?$|^(?:(?:fd&c|d&c|ext\. d&c|acid|basic|disperse|hc) )?(?:red|yellow|blue|orange|green|violet|brown) (?:no\. ?)?\d+(?: (?:aluminum )?lake)?$/,
  // The pigments are chromium oxides, cobalt aluminum oxide, copper and gold.
  metals:
    /\b(?:nickel|cobalt|chromium|(?:di)?chromate|copper|cupric)\b|\bgold\b(?! of pleasure)|^ci 77(?:288|289|346|400|480)$/,
};

export function findAllergens(
  ingredients: readonly Ingredient[],
): Partial<Record<AllergenCategory, string[]>> {
  return matchIngredientFamilies(
    ingredients,
    ALLERGEN_INGREDIENTS,
    ALLERGEN_PATTERNS,
  );
}

export function isEssentialOil(name: string): boolean {
  return ESSENTIAL_OIL_PATTERN.test(name);
}
