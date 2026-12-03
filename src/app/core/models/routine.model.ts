import { Product } from "./product.model";

export type MakeupStep =
  | "skin-prep"
  | "primer"
  | "foundation"
  | "concealer"
  | "powder"
  | "blush-bronzer"
  | "eyes-brows"
  | "lips"
  | "setting-spray";

export type SkincareStep =
  "cleanser" | "toner" | "serum" | "eye-cream" | "moisturizer" | "spf";

export type RoutineStep = MakeupStep | SkincareStep;
export type RoutinePeriod = "am" | "pm";
export type RoutineKind = "skincare" | "makeup";

export interface RoutineStepMetadata {
  step: RoutineStep;
  label: string;
  order: number;
  optional: true;
  kind: RoutineKind;
}

export const SKINCARE_STEP_METADATA: readonly RoutineStepMetadata[] = [
  {
    step: "cleanser",
    label: "Cleanser",
    order: 1,
    optional: true,
    kind: "skincare",
  },
  { step: "toner", label: "Toner", order: 2, optional: true, kind: "skincare" },
  { step: "serum", label: "Serum", order: 3, optional: true, kind: "skincare" },
  {
    step: "eye-cream",
    label: "Eye Cream",
    order: 4,
    optional: true,
    kind: "skincare",
  },
  {
    step: "moisturizer",
    label: "Moisturizer",
    order: 5,
    optional: true,
    kind: "skincare",
  },
  { step: "spf", label: "SPF", order: 6, optional: true, kind: "skincare" },
];

export const MAKEUP_STEP_METADATA: readonly RoutineStepMetadata[] = [
  {
    step: "skin-prep",
    label: "Skin Prep",
    order: 1,
    optional: true,
    kind: "makeup",
  },
  { step: "primer", label: "Primer", order: 2, optional: true, kind: "makeup" },
  {
    step: "foundation",
    label: "Foundation",
    order: 3,
    optional: true,
    kind: "makeup",
  },
  {
    step: "concealer",
    label: "Concealer",
    order: 4,
    optional: true,
    kind: "makeup",
  },
  { step: "powder", label: "Powder", order: 5, optional: true, kind: "makeup" },
  {
    step: "blush-bronzer",
    label: "Blush / Bronzer",
    order: 6,
    optional: true,
    kind: "makeup",
  },
  {
    step: "eyes-brows",
    label: "Eyes & Brows",
    order: 7,
    optional: true,
    kind: "makeup",
  },
  { step: "lips", label: "Lips", order: 8, optional: true, kind: "makeup" },
  {
    step: "setting-spray",
    label: "Setting Spray",
    order: 9,
    optional: true,
    kind: "makeup",
  },
];

export const ROUTINE_STEP_METADATA: readonly RoutineStepMetadata[] = [
  ...SKINCARE_STEP_METADATA,
  ...MAKEUP_STEP_METADATA,
];

export interface RoutineSlot {
  step: RoutineStep;
  product: Product | null;
}

export interface Routine {
  name: string;
  period: RoutinePeriod;
  slots: RoutineSlot[];
}
