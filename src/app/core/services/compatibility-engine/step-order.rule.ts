import { CompatibilityWarning } from "../../models/compatibility.model";
import { RoutineSlot } from "../../models/routine.model";
import { createWarning, WarningSource } from "./warning";

const STEP_ORDER_SOURCE: WarningSource = {
  label: "American Academy of Dermatology - Applying skin care products",
  url: "https://www.aad.org/skin-care-basics/apply-skin-care-certain-order",
};

export function evaluateStepOrder(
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
        createWarning(
          "routine-step-order",
          "tip",
          "Routine step order",
          "Reorder populated steps to follow the recommended routine sequence.",
          [previous.product!.id, current.product!.id],
          STEP_ORDER_SOURCE,
        ),
      ];
    }
  }
  return [];
}
