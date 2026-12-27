import { Injectable } from "@angular/core";
import { CompatibilityWarning } from "../models/compatibility.model";
import { AllergenCategory, Product } from "../models/product.model";
import { Routine, RoutineSlot } from "../models/routine.model";
import { evaluateActiveConflicts } from "./compatibility-engine/active-conflict.rule";
import { evaluateAllergenExclusions } from "./compatibility-engine/allergen.rule";
import { evaluateFaceBaseLayering } from "./compatibility-engine/base-layer.rule";
import { evaluateMorningSunscreen } from "./compatibility-engine/morning-sunscreen.rule";
import { ParsedSlot } from "./compatibility-engine/parsed-slot";
import { evaluateStepOrder } from "./compatibility-engine/step-order.rule";
import { evaluateUseBy } from "./compatibility-engine/use-by.rule";
import { InciParseResult, InciParserService } from "./inci-parser.service";

@Injectable({ providedIn: "root" })
export class CompatibilityEngineService {
  /** Comparing alternatives checks the same ingredient lists many times. */
  private readonly parsedLists = new Map<string | null, InciParseResult>();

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
      ...evaluateStepOrder(populatedSlots),
      ...evaluateActiveConflicts(parsedSlots),
      ...evaluateMorningSunscreen(routine, parsedSlots),
      ...evaluateFaceBaseLayering(parsedSlots),
      ...evaluateAllergenExclusions(parsedSlots, excludedAllergens),
      ...evaluateUseBy(parsedSlots, now),
    ];
  }

  /** Checks one product, outside a routine: avoided ingredients and expiry. */
  evaluateProduct(
    product: Product,
    excludedAllergens: readonly AllergenCategory[],
    now: Date = new Date(),
  ): CompatibilityWarning[] {
    const { allergenIngredients } = this.parse(product.ingredientsRaw);
    return [
      ...evaluateAllergenExclusions(
        [{ product, allergenIngredients }],
        excludedAllergens,
      ),
      ...evaluateUseBy([{ product }], now),
    ];
  }

  private parse(ingredientsRaw: string | null): InciParseResult {
    let parsed = this.parsedLists.get(ingredientsRaw);
    if (!parsed) {
      parsed = this.inciParser.parse(ingredientsRaw);
      this.parsedLists.set(ingredientsRaw, parsed);
    }
    return parsed;
  }

  private parseSlot(slot: RoutineSlot & { product: Product }): ParsedSlot {
    const parsed = this.parse(slot.product.ingredientsRaw);
    return {
      slot,
      product: slot.product,
      baseType: parsed.baseType,
      actives: parsed.actives,
      allergenIngredients: parsed.allergenIngredients,
    };
  }
}
