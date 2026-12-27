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

/** Families with too many label variants to list by name. */
const ALLERGEN_PATTERNS: Partial<Record<AllergenCategory, RegExp>> = {
  // Aromatic plants whose distilled or pressed oils are essential oils. Their
  // seed oils are carrier oils, so those are excluded.
  essential_oils:
    /^(?:aniba|anthemis|cananga|cedrus|cinnamomum|citrus|cymbopogon|eucalyptus|eugenia|foeniculum|jasminum|juniperus|laurus|lavandula|melaleuca|mentha|pelargonium|pinus|pogostemon|rosa damascena|rosa \w+ flower|rosmarinus|santalum|zingiber)\b(?!.*\bseed\b).*\boil(?:\/extract)?$/,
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

const ZERO_WIDTH_CHARACTERS = /[\u00ad\u200b-\u200d\u2060\ufeff]/g;

/**
 * Separators between ingredients: commas and semicolons outside brackets,
 * except commas inside numbers such as "1,2-hexanediol" or "0,5%".
 */
const INGREDIENT_SEPARATOR =
  /(?:;|,(?!(?<=\d,)(?:\d+(?:,\d+)*-[a-z]|\d+\s*%)))(?![^()]*\))/;

/** Brackets that belong to a chemical name, such as "bis(tripeptide-1)". */
const NAME_BRACKETS = /\b(poly|bis|tri|tris|tetrakis) ?\(([^()]*)\)/g;

interface Ingredient {
  name: string;
  /** Names given in brackets, such as "water" in "Aqua (Water)". */
  bracketed: string[];
  /** Whether the label has a Colour Index number, which marks a pigment. */
  isColorant: boolean;
}

type IngredientTest = (name: string) => boolean;

@Injectable({ providedIn: "root" })
export class InciParserService {
  parse(ingredientsRaw: string | null | undefined): InciParseResult {
    const ingredients = this.tokenize(ingredientsRaw);
    const normalizedIngredients = ingredients.map(({ name }) => name);
    if (ingredients.length < 3) {
      // Short lists are treated as incomplete, except a single pure oil such
      // as coconut oil: with an oil listed first, the base is oil either way.
      const isPureOil = ingredients.length === 1 && this.isOil(ingredients[0]);
      return {
        baseType: isPureOil ? "oil" : "unknown",
        actives: [],
        allergens: [],
        normalizedIngredients,
        activeIngredients: {},
        allergenIngredients: {},
      };
    }

    // Titanium dioxide and zinc oxide are also pigments. Labelled as a
    // colorant (CI 77891, CI 77947), they are not evidence of a UV filter.
    const activeIngredients = this.matchIngredientFamilies(
      ingredients.filter(({ isColorant }) => !isColorant),
      ACTIVE_INGREDIENTS,
    );
    const allergenIngredients = this.matchIngredientFamilies(
      ingredients,
      ALLERGEN_INGREDIENTS,
      ALLERGEN_PATTERNS,
    );

    return {
      baseType: this.inferBase(ingredients),
      actives: Object.keys(activeIngredients) as ActiveFamily[],
      allergens: Object.keys(allergenIngredients) as AllergenCategory[],
      normalizedIngredients,
      activeIngredients,
      allergenIngredients,
    };
  }

  private tokenize(ingredientsRaw: string | null | undefined): Ingredient[] {
    if (!ingredientsRaw?.trim()) return [];

    return ingredientsRaw
      .replace(ZERO_WIDTH_CHARACTERS, "")
      .toLowerCase()
      .replace(/\bc\.?i\.? ?(?=\d{5}\b)/g, "ci ")
      .split(INGREDIENT_SEPARATOR)
      .map((label) => this.readLabel(label))
      .filter(({ name }) => /[a-z]{2,}/.test(name));
  }

  private readLabel(label: string): Ingredient {
    const bracketed: string[] = [];
    let name = label.replace(NAME_BRACKETS, "$1<$2>");
    while (/\([^()]*\)/.test(name)) {
      name = name.replace(/\(([^()]*)\)/g, (_match, content: string) => {
        bracketed.push(
          ...content.split(/[,;/]/).map((part) => this.clean(part)),
        );
        return " ";
      });
    }
    return {
      name: this.clean(name),
      bracketed: bracketed.filter(Boolean),
      isColorant: /\bci \d{5}\b/.test(label),
    };
  }

  private clean(text: string): string {
    const name = text
      .replace(/[()]/g, " ")
      .replace(/</g, "(")
      .replace(/>/g, ")")
      .replace(/\b\d+(?:[.,]\d+)?\s*%/g, " ")
      .replace(/\s+/g, " ")
      .trim()
      .replace(
        /^(?:and |(?:may contain|(?:(?:in)?active )?ingredients?)\s*:\s*)/,
        "",
      )
      .replace(/[.*]+$/, "")
      .trim();
    return name === "alcohol denat" ? "alcohol denat." : name;
  }

  /**
   * Finds which of an ingredient's label names pass the test. Labels often
   * give synonyms: "Aqua/Water", "Aroma / Flavor" or "Parfum
   * (Fragrance)". A slash without spaces can also be part of one name, such as
   * "Lactic Acid/Glycolic Acid Copolymer", so there every part has to pass.
   */
  private matchingNames(
    { name, bracketed }: Ingredient,
    test: IngredientTest,
  ): string[] {
    if (test(name)) return [name];

    const synonym = name.split(" / ").find(test);
    if (synonym) return [synonym];

    if (
      name.includes("/") &&
      name.split("/").every((part) => test(part.trim()))
    )
      return [name];

    return bracketed.filter(test);
  }

  private matchIngredientFamilies<Family extends string>(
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
        this.matchingNames(
          ingredient,
          (name) => names.includes(name) || (pattern?.test(name) ?? false),
        ),
      );
      if (found.length) matches[family] = [...new Set(found)];
    }

    return matches;
  }

  private inferBase(ingredients: readonly Ingredient[]): BaseType {
    // Some labels list active ingredients before the rest of the formula, so
    // the base starts at the first ingredient that is not an active.
    const start = ingredients.findIndex(
      (ingredient) => !this.isActive(ingredient),
    );
    if (start < 0) return "unknown";

    const topFive = ingredients.slice(start, start + 5);
    const topThree = topFive.slice(0, 3);
    const firstIngredient = topFive[0];
    const hasWaterInTopThree = topThree.some((item) => this.isWater(item));
    const hasSiliconeInTopThree = topThree.some((item) =>
      this.isSilicone(item),
    );

    if (this.isWater(firstIngredient) && !hasSiliconeInTopThree) return "water";
    if (
      hasSiliconeInTopThree ||
      (!hasWaterInTopThree && topFive.some((item) => this.isSilicone(item)))
    ) {
      return "silicone";
    }

    const oilCount = topFive.filter((item) => this.isOil(item)).length;
    if (!hasWaterInTopThree && (this.isOil(firstIngredient) || oilCount >= 4)) {
      return "oil";
    }

    return "unknown";
  }

  private isActive(ingredient: Ingredient): boolean {
    return (
      !ingredient.isColorant &&
      Object.values(ACTIVE_INGREDIENTS).some(
        (names) =>
          this.matchingNames(ingredient, (name) => names.includes(name))
            .length > 0,
      )
    );
  }

  private isWater(ingredient: Ingredient): boolean {
    return (
      this.matchingNames(ingredient, (name) => WATER_PATTERN.test(name))
        .length > 0
    );
  }

  private isSilicone({ name }: Ingredient): boolean {
    return SILICONE_PATTERN.test(name) && name !== "drometrizole trisiloxane";
  }

  private isOil(ingredient: Ingredient): boolean {
    return (
      this.matchingNames(
        ingredient,
        (name) =>
          OIL_INGREDIENTS.has(name) ||
          (OIL_PATTERN.test(name) &&
            !EMULSIFIER_PATTERN.test(name) &&
            !ALLERGEN_PATTERNS.essential_oils!.test(name)),
      ).length > 0
    );
  }
}
