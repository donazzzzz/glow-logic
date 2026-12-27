import { CompatibilityWarning } from "../../models/compatibility.model";
import { ActiveFamily } from "../../models/product.model";
import { ParsedSlot } from "./parsed-slot";
import { createWarning, WarningSource } from "./warning";

const RETINOID_ACID_SOURCE: WarningSource = {
  label: "DermNet NZ - Topical retinoids",
  url: "https://dermnetnz.org/topics/topical-retinoids",
};

const RETINOID_BENZOYL_PEROXIDE_SOURCE: WarningSource = {
  label:
    "Journal of Dermatology and Therapy - Encapsulated benzoyl peroxide/tretinoin",
  url: "https://link.springer.com/article/10.1007/s13555-023-01095-8",
};

const VITAMIN_C_COPPER_SOURCE: WarningSource = {
  label: "BioEvidenceHub - Peptides and vitamin C formulation evidence",
  url: "https://bioevidencehub.com/en_gb/peptides-and-vitamin-c/",
};

export function evaluateActiveConflicts(
  slots: readonly ParsedSlot[],
): CompatibilityWarning[] {
  const rules: ReadonlyArray<{
    left: ActiveFamily;
    right: ActiveFamily;
    title: string;
    explanation: string;
    source: WarningSource;
  }> = [
    {
      left: "retinoid",
      right: "aha_bha",
      title: "Retinoid and exfoliating acid",
      explanation:
        "Combining active products can be irritating for some people. This is a precaution, not a universal incompatibility; follow product directions and individual professional advice.",
      source: RETINOID_ACID_SOURCE,
    },
    {
      left: "retinoid",
      right: "benzoyl_peroxide",
      title: "Retinoid and benzoyl peroxide",
      explanation:
        "Encapsulated formulations containing both ingredients have been studied, but an ingredient-only check cannot assess the stability or irritation profile of your specific products. Follow product directions.",
      source: RETINOID_BENZOYL_PEROXIDE_SOURCE,
    },
    {
      left: "vitamin_c",
      right: "copper_peptides",
      title: "Vitamin C and copper peptides",
      explanation:
        "No universal incompatibility is established. Results from specific tested formulations do not guarantee that separately formulated products can be mixed; follow product-specific directions.",
      source: VITAMIN_C_COPPER_SOURCE,
    },
  ];
  const warnings: CompatibilityWarning[] = [];

  for (const rule of rules) {
    const left = slots.filter((slot) => slot.actives.includes(rule.left));
    const right = slots.filter((slot) => slot.actives.includes(rule.right));
    if (left.length && right.length) {
      warnings.push(
        createWarning(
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
