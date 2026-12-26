import { Injectable } from "@angular/core";
import {
  ActiveFamily,
  AllergenCategory,
  BaseType,
  Product,
} from "../models/product.model";
import {
  CompatibilityWarning,
  WarningSeverityLabel,
} from "../models/compatibility.model";
import { Routine, RoutineSlot, RoutineStep } from "../models/routine.model";
import { InciParserService } from "./inci-parser.service";

const FACE_BASE_STEPS = new Set<RoutineStep>([
  "moisturizer",
  "spf",
  "primer",
  "foundation",
  "concealer",
]);
const PHOTOSENSITIZING_ACTIVES = new Set<ActiveFamily>(["retinoid", "aha_bha"]);

const REFERENCES = {
  retinoidAndAcid: {
    label: "DermNet NZ - Topical retinoids",
    url: "https://dermnetnz.org/topics/topical-retinoids",
  },
  retinoidAndBenzoylPeroxide: {
    label:
      "Journal of Dermatology and Therapy - Encapsulated benzoyl peroxide/tretinoin",
    url: "https://link.springer.com/article/10.1007/s13555-023-01095-8",
  },
  vitaminCAndCopperPeptides: {
    label: "BioEvidenceHub - Peptides and vitamin C formulation evidence",
    url: "https://bioevidencehub.com/en_gb/peptides-and-vitamin-c/",
  },
  sunscreen: {
    label: "DermNet NZ - Topical retinoids",
    url: "https://dermnetnz.org/topics/topical-retinoids",
  },
  allergens: {
    label: "DermNet NZ - Fragrance allergy",
    url: "https://dermnetnz.org/topics/fragrance-allergy",
  },
  essentialOils: {
    label: "DermNet NZ - Allergic contact dermatitis to essential oils",
    url: "https://dermnetnz.org/topics/allergic-contact-dermatitis-to-essential-oils",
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
  copper: {
    label: "PubMed - Copper hypersensitivity (Contact Dermatitis review)",
    url: "https://pubmed.ncbi.nlm.nih.gov/25098945/",
  },
  propyleneGlycol: {
    label: "DermNet NZ - Contact allergy to propylene glycol",
    url: "https://dermnetnz.org/topics/contact-allergy-to-propylene-glycol",
  },
  cosmeticReactions: {
    label: "DermNet NZ - Contact reactions to cosmetics",
    url: "https://dermnetnz.org/topics/contact-reactions-to-cosmetics",
  },
  pao: {
    label: "EU Cosmetics Regulation (EC) No 1223/2009",
    url: "https://eur-lex.europa.eu/eli/reg/2009/1223/oj",
  },
  makeupBases: {
    label: "Lab Muffin Beauty Science - Foundation clumping",
    url: "https://labmuffin.com/fixing-foundation-clumping-with-video/",
  },
  routineOrder: {
    label: "American Academy of Dermatology - Applying skin care products",
    url: "https://www.aad.org/skin-care-basics/apply-skin-care-certain-order",
  },
} as const;

const ALLERGEN_REFERENCES: Record<
  AllergenCategory,
  { label: string; url: string; title: string }
> = {
  fragrance: { ...REFERENCES.allergens, title: "Fragrance sensitivity match" },
  essential_oils: {
    ...REFERENCES.essentialOils,
    title: "Essential oil sensitivity match",
  },
  drying_alcohol: {
    ...REFERENCES.cosmeticReactions,
    title: "Drying alcohol sensitivity match",
  },
  lanolin: { ...REFERENCES.lanolin, title: "Lanolin sensitivity match" },
  talc: {
    ...REFERENCES.cosmeticReactions,
    title: "Cosmetic ingredient sensitivity match",
  },
  parabens: { ...REFERENCES.parabens, title: "Paraben sensitivity match" },
  sulfates: { ...REFERENCES.sulfates, title: "Sulfate sensitivity match" },
  bee_products: {
    ...REFERENCES.propolis,
    title: "Propolis or bee product sensitivity match",
  },
  dyes: { ...REFERENCES.dyes, title: "Dye sensitivity match" },
  metals: { ...REFERENCES.metals, title: "Metal sensitivity match" },
  propylene_glycol: {
    ...REFERENCES.propyleneGlycol,
    title: "Propylene glycol sensitivity match",
  },
};

/** Copper has its own source because the general metals source omits it. */
const COPPER_PATTERN = /\b(?:copper|cupric)\b|^ci 77400$/;

interface ParsedSlot {
  slot: RoutineSlot;
  product: Product;
  baseType: BaseType;
  actives: ActiveFamily[];
  allergenIngredients: Partial<Record<AllergenCategory, string[]>>;
}

@Injectable({ providedIn: "root" })
export class CompatibilityEngineService {
  constructor(private readonly inciParser: InciParserService) {}

  evaluate(
    routine: Routine,
    excludedAllergens: readonly AllergenCategory[] = [],
    now: Date = new Date(),
  ): CompatibilityWarning[] {
    const populatedSlots = routine.slots.filter(
      (slot): slot is RoutineSlot & { product: Product } =>
        slot.product !== null,
    );
    const parsedSlots = populatedSlots.map((slot) => this.parseSlot(slot));

    return [
      ...this.evaluateStepOrder(populatedSlots),
      ...this.evaluateActiveConflicts(parsedSlots),
      ...this.evaluateMorningSunscreen(routine, parsedSlots),
      ...this.evaluateFaceBaseLayering(parsedSlots),
      ...this.evaluateAllergenExclusions(parsedSlots, excludedAllergens),
      ...this.evaluatePao(parsedSlots, now),
    ];
  }

  /** Checks one product, outside a routine, for ingredients the user avoids. */
  evaluateProduct(
    product: Product,
    excludedAllergens: readonly AllergenCategory[],
  ): CompatibilityWarning[] {
    const { allergenIngredients } = this.inciParser.parse(
      product.ingredientsRaw,
    );
    return this.evaluateAllergenExclusions(
      [{ product, allergenIngredients }],
      excludedAllergens,
    );
  }

  private parseSlot(slot: RoutineSlot & { product: Product }): ParsedSlot {
    const parsed = this.inciParser.parse(slot.product.ingredientsRaw);
    return {
      slot,
      product: slot.product,
      baseType: parsed.baseType,
      actives: parsed.actives,
      allergenIngredients: parsed.allergenIngredients,
    };
  }

  private evaluateStepOrder(
    slots: readonly RoutineSlot[],
  ): CompatibilityWarning[] {
    const rank = new Map<string, number>();
    let order = 0;
    for (const step of [
      "cleanser",
      "toner",
      "serum",
      "eye-cream",
      "moisturizer",
      "spf",
      "primer",
      "foundation",
      "concealer",
      "powder",
      "blush",
      "bronzer",
      "eyes-brows",
      "lips",
      "setting-spray",
    ]) {
      rank.set(step, order++);
    }

    for (let index = 1; index < slots.length; index += 1) {
      const previous = slots[index - 1];
      const current = slots[index];
      if (rank.get(current.step)! < rank.get(previous.step)!) {
        return [
          this.warning(
            "routine-step-order",
            "tip",
            "Routine step order",
            "Reorder populated steps to follow the recommended routine sequence.",
            [previous.product!.id, current.product!.id],
            REFERENCES.routineOrder,
          ),
        ];
      }
    }
    return [];
  }

  private evaluateActiveConflicts(
    slots: readonly ParsedSlot[],
  ): CompatibilityWarning[] {
    const rules: ReadonlyArray<{
      left: ActiveFamily;
      right: ActiveFamily;
      title: string;
      explanation: string;
      source: { label: string; url: string };
    }> = [
      {
        left: "retinoid",
        right: "aha_bha",
        title: "Retinoid and exfoliating acid",
        explanation:
          "Combining active products can be irritating for some people. This is a precaution, not a universal incompatibility; follow product directions and individual professional advice.",
        source: REFERENCES.retinoidAndAcid,
      },
      {
        left: "retinoid",
        right: "benzoyl_peroxide",
        title: "Retinoid and benzoyl peroxide",
        explanation:
          "Encapsulated formulations containing both ingredients have been studied, but an ingredient-only check cannot assess the stability or irritation profile of your specific products. Follow product directions.",
        source: REFERENCES.retinoidAndBenzoylPeroxide,
      },
      {
        left: "vitamin_c",
        right: "copper_peptides",
        title: "Vitamin C and copper peptides",
        explanation:
          "No universal incompatibility is established. Results from specific tested formulations do not guarantee that separately formulated products can be mixed; follow product-specific directions.",
        source: REFERENCES.vitaminCAndCopperPeptides,
      },
    ];
    const warnings: CompatibilityWarning[] = [];

    for (const rule of rules) {
      const left = slots.filter((slot) => slot.actives.includes(rule.left));
      const right = slots.filter((slot) => slot.actives.includes(rule.right));
      if (left.length && right.length) {
        warnings.push(
          this.warning(
            `${rule.left}-${rule.right}`,
            "caution",
            rule.title,
            rule.explanation,
            [...new Set([...left, ...right].map(({ product }) => product.id))],
            rule.source,
          ),
        );
      }
    }

    return warnings;
  }

  private evaluateMorningSunscreen(
    routine: Routine,
    slots: readonly ParsedSlot[],
  ): CompatibilityWarning[] {
    if (routine.period !== "am") return [];
    const photosensitizingSlots = slots.filter((slot) =>
      slot.actives.some((active) => PHOTOSENSITIZING_ACTIVES.has(active)),
    );
    const hasSpf = slots.some(({ slot }) => slot.step === "spf");

    if (!photosensitizingSlots.length || hasSpf) return [];
    return [
      this.warning(
        "morning-actives-without-spf",
        "caution",
        "Morning active without SPF",
        "A morning routine contains a retinoid or exfoliating acid, but the SPF step is unassigned.",
        photosensitizingSlots.map(({ product }) => product.id),
        REFERENCES.sunscreen,
      ),
    ];
  }

  private evaluateFaceBaseLayering(
    slots: readonly ParsedSlot[],
  ): CompatibilityWarning[] {
    const faceBaseSlots = slots
      .filter(({ slot }) => FACE_BASE_STEPS.has(slot.step))
      .sort(
        (left, right) =>
          this.faceStepOrder(left.slot.step) -
          this.faceStepOrder(right.slot.step),
      );

    const warnings: CompatibilityWarning[] = [];
    for (let index = 1; index < faceBaseSlots.length; index += 1) {
      const previous = faceBaseSlots[index - 1];
      const current = faceBaseSlots[index];
      if (
        previous.baseType === "unknown" ||
        current.baseType === "unknown" ||
        previous.baseType === current.baseType
      ) {
        continue;
      }

      warnings.push(
        this.warning(
          `base-layer-${previous.slot.step}-${current.slot.step}`,
          "caution",
          "Possible base-layer pilling",
          `${this.baseLabel(previous.baseType)} ${previous.slot.step} and ${this.baseLabel(current.baseType)} ${current.slot.step} may not layer smoothly. This is a formulation-based caution, not a certainty.`,
          [previous.product.id, current.product.id],
          REFERENCES.makeupBases,
        ),
      );
    }
    return warnings;
  }

  private evaluateAllergenExclusions(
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
            source: REFERENCES.copper,
            ingredients: matched.filter(isCopper),
          },
        ]) {
          if (!ingredients.length) continue;
          warnings.push(
            this.warning(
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

  private evaluatePao(
    slots: readonly ParsedSlot[],
    now: Date,
  ): CompatibilityWarning[] {
    return slots.flatMap(({ slot, product }) => {
      const paoMonths = product.paoMonths;
      const openedAt = product.openedAt;
      if (
        paoMonths == null ||
        !openedAt ||
        !Number.isFinite(paoMonths) ||
        paoMonths <= 0
      ) {
        return [];
      }

      const openedDate = new Date(openedAt);
      if (Number.isNaN(openedDate.getTime())) return [];
      const expiry = this.addMonths(openedDate, paoMonths);
      if (expiry >= now) return [];

      return [
        this.warning(
          `expired-pao-${product.id}`,
          "caution",
          "Period after opening passed",
          `${product.name} is beyond its ${paoMonths} month period after opening.`,
          [product.id],
          REFERENCES.pao,
        ),
      ];
    });
  }

  private addMonths(date: Date, months: number): Date {
    const result = new Date(date);
    const day = result.getDate();
    result.setDate(1);
    result.setMonth(result.getMonth() + months);
    const lastDay = new Date(
      result.getFullYear(),
      result.getMonth() + 1,
      0,
    ).getDate();
    result.setDate(Math.min(day, lastDay));
    return result;
  }

  private faceStepOrder(step: RoutineStep): number {
    const order: Partial<Record<RoutineStep, number>> = {
      moisturizer: 1,
      spf: 2,
      primer: 3,
      foundation: 4,
      concealer: 5,
    };
    return order[step] ?? Number.MAX_SAFE_INTEGER;
  }

  private baseLabel(baseType: BaseType): string {
    return baseType === "water"
      ? "Water-based"
      : baseType === "silicone"
        ? "Silicone-based"
        : "Oil-based";
  }

  private warning(
    id: string,
    severity: CompatibilityWarning["severity"],
    title: string,
    explanation: string,
    affectedProductIds: string[],
    source: { label: string; url: string },
  ): CompatibilityWarning {
    const severityLabels: Record<
      CompatibilityWarning["severity"],
      WarningSeverityLabel
    > = {
      high: "High Risk",
      caution: "Caution",
      tip: "Tip",
    };
    return {
      id,
      severity,
      severityLabel: severityLabels[severity],
      title,
      explanation,
      affectedProductIds,
      sourceLabel: source.label,
      sourceUrl: source.url,
    };
  }
}
