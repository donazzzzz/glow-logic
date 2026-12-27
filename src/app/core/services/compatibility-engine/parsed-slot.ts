import {
  ActiveFamily,
  AllergenCategory,
  BaseType,
  Product,
} from "../../models/product.model";
import { RoutineSlot } from "../../models/routine.model";

/** A filled routine step with what the parser found in its product. */
export interface ParsedSlot {
  slot: RoutineSlot;
  product: Product;
  baseType: BaseType;
  actives: ActiveFamily[];
  allergenIngredients: Partial<Record<AllergenCategory, string[]>>;
}
