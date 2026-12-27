import { inject, Injectable } from "@angular/core";
import { CompatibilityWarning } from "../models/compatibility.model";
import { AllergenCategory, Product } from "../models/product.model";
import { Routine, RoutineStep } from "../models/routine.model";
import { FACE_BASE_STEPS } from "./compatibility-engine/base-layer.rule";
import { CompatibilityEngineService } from "./compatibility-engine.service";

export interface RoutineAlternative {
  step: RoutineStep;
  /** The product to swap out, or null when the step is still empty. */
  replaces: Product | null;
  /** Best matches first. Empty when nothing in the catalog fits. */
  options: Product[];
}

const MAX_OPTIONS = 3;

/**
 * Some steps hold different kinds of products, and a brow gel cannot replace a
 * mascara. The first matching kind counts.
 */
const PRODUCT_KINDS: Partial<Record<RoutineStep, readonly RegExp[]>> = {
  serum: [/\bwash\b/i],
  bronzer: [/bronz/i, /contour/i, /highlight|glow/i],
  "eyes-brows": [/mascara/i, /eyeliner/i, /brow/i],
  lips: [
    /lip ?liner|lip cheat|(?:color|lip) pencil/i,
    /lipstick/i,
    /gloss|\boil\b|plump/i,
    /balm|mask|treatment|lip care|tint/i,
  ],
};

/** Suggests catalog products that solve a routine's compatibility warnings. */
@Injectable({ providedIn: "root" })
export class AlternativeFinderService {
  private readonly engine = inject(CompatibilityEngineService);

  find(
    routine: Routine,
    warnings: readonly CompatibilityWarning[],
    catalog: readonly Product[],
    excludedAllergens: readonly AllergenCategory[] = [],
  ): RoutineAlternative[] {
    const steps = new Set(
      warnings.flatMap((warning) => this.stepsToChange(routine, warning)),
    );
    return routine.slots
      .filter(({ step }) => steps.has(step))
      .map(({ step, product }) => ({
        step,
        replaces: product,
        options: catalog
          .filter(
            (candidate) =>
              candidate.routineStep === step &&
              candidate.id !== product?.id &&
              this.isSameKind(step, product, candidate) &&
              this.fits(routine, step, candidate, excludedAllergens),
          )
          .sort(
            (left, right) =>
              this.similarity(product, right) - this.similarity(product, left),
          )
          .slice(0, MAX_OPTIONS),
      }));
  }

  private stepsToChange(
    routine: Routine,
    { id, severity, affectedProductIds }: CompatibilityWarning,
  ): RoutineStep[] {
    // Another product does not fix the step order, and an expired product
    // needs a new package rather than a different product.
    if (severity === "tip" || id.startsWith("expired-pao-")) return [];
    if (id === "morning-actives-without-spf") return ["spf"];
    return routine.slots
      .filter(
        ({ product }) => product && affectedProductIds.includes(product.id),
      )
      .map(({ step }) => step);
  }

  /** Whether the candidate can be checked and causes no warning itself. */
  private fits(
    routine: Routine,
    step: RoutineStep,
    candidate: Product,
    excludedAllergens: readonly AllergenCategory[],
  ): boolean {
    if (!candidate.ingredientsRaw?.trim()) return false;
    if (FACE_BASE_STEPS.has(step) && candidate.baseType === "unknown") {
      return false;
    }
    const slots = routine.slots.map((slot) =>
      slot.step === step ? { step, product: candidate } : slot,
    );
    return !this.engine
      .evaluate({ ...routine, slots }, excludedAllergens)
      .some(({ affectedProductIds }) =>
        affectedProductIds.includes(candidate.id),
      );
  }

  private isSameKind(
    step: RoutineStep,
    product: Product | null,
    candidate: Product,
  ): boolean {
    const kinds = PRODUCT_KINDS[step];
    if (!kinds) return true;
    const kindOf = ({ name }: Product) =>
      kinds.findIndex((kind) => kind.test(name));
    return !product || kindOf(product) === kindOf(candidate);
  }

  /** Shared active ingredients count most, then the price tier. */
  private similarity(product: Product | null, candidate: Product): number {
    if (!product) return 0;
    const sharedActives = candidate.detectedActives.filter((active) =>
      product.detectedActives.includes(active),
    ).length;
    return sharedActives * 2 + (candidate.tier === product.tier ? 1 : 0);
  }
}
