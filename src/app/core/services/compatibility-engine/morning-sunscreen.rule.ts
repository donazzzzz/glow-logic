import { CompatibilityWarning } from "../../models/compatibility.model";
import { ActiveFamily } from "../../models/product.model";
import { Routine } from "../../models/routine.model";
import { ParsedSlot } from "./parsed-slot";
import { createWarning, WarningSource } from "./warning";

const PHOTOSENSITIZING_ACTIVES = new Set<ActiveFamily>(["retinoid", "aha_bha"]);

const SUNSCREEN_SOURCE: WarningSource = {
  label: "DermNet NZ - Topical retinoids",
  url: "https://dermnetnz.org/topics/topical-retinoids",
};

export function evaluateMorningSunscreen(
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
    createWarning(
      "morning-actives-without-spf",
      "caution",
      "Morning active without SPF",
      "A morning routine contains a retinoid or exfoliating acid, but the SPF step is unassigned.",
      photosensitizingSlots.map(({ product }) => product.id),
      SUNSCREEN_SOURCE,
    ),
  ];
}
