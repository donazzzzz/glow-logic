import { CompatibilityWarning } from "../../models/compatibility.model";
import { BaseType } from "../../models/product.model";
import { RoutineStep } from "../../models/routine.model";
import { ParsedSlot } from "./parsed-slot";
import { createWarning, WarningSource } from "./warning";

/** Steps whose formula bases are compared with each other. */
export const FACE_BASE_STEPS: ReadonlySet<RoutineStep> = new Set<RoutineStep>([
  "moisturizer",
  "spf",
  "primer",
  "foundation",
  "concealer",
]);

const BASE_LAYER_SOURCE: WarningSource = {
  label: "Lab Muffin Beauty Science - Foundation clumping",
  url: "https://labmuffin.com/fixing-foundation-clumping-with-video/",
};

export function evaluateFaceBaseLayering(
  slots: readonly ParsedSlot[],
): CompatibilityWarning[] {
  const faceBaseSlots = slots
    .filter(({ slot }) => FACE_BASE_STEPS.has(slot.step))
    .sort(
      (left, right) =>
        faceStepOrder(left.slot.step) - faceStepOrder(right.slot.step),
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
      createWarning(
        `base-layer-${previous.slot.step}-${current.slot.step}`,
        "caution",
        "Possible base-layer pilling",
        `${baseLabel(previous.baseType)} ${previous.slot.step} and ${baseLabel(current.baseType)} ${current.slot.step} may not layer smoothly. This is a formulation-based caution, not a certainty.`,
        [previous.product.id, current.product.id],
        BASE_LAYER_SOURCE,
      ),
    );
  }
  return warnings;
}

function faceStepOrder(step: RoutineStep): number {
  const order: Partial<Record<RoutineStep, number>> = {
    moisturizer: 1,
    spf: 2,
    primer: 3,
    foundation: 4,
    concealer: 5,
  };
  return order[step] ?? Number.MAX_SAFE_INTEGER;
}

function baseLabel(baseType: BaseType): string {
  return baseType === "water"
    ? "Water-based"
    : baseType === "silicone"
      ? "Silicone-based"
      : "Oil-based";
}
