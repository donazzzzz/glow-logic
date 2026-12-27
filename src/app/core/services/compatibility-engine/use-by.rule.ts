import { CompatibilityWarning } from "../../models/compatibility.model";
import { isPastUseBy } from "../shelf-life";
import { ParsedSlot } from "./parsed-slot";
import { createWarning, WarningSource } from "./warning";

const USE_BY_SOURCE: WarningSource = {
  label: "EU Cosmetics Regulation (EC) No 1223/2009",
  url: "https://eur-lex.europa.eu/eli/reg/2009/1223/oj",
};

export function evaluateUseBy(
  slots: readonly Pick<ParsedSlot, "product">[],
  now: Date,
): CompatibilityWarning[] {
  return slots
    .filter(({ product }) => isPastUseBy(product, now))
    .map(({ product }) =>
      createWarning(
        `expired-pao-${product.id}`,
        "caution",
        "Period after opening passed",
        `${product.name} is beyond its ${product.paoMonths} month period after opening.`,
        [product.id],
        USE_BY_SOURCE,
      ),
    );
}
