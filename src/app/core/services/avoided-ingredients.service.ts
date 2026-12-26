import { computed, inject, Injectable } from "@angular/core";
import { CatalogStoreService } from "./catalog-store.service";
import { CompatibilityEngineService } from "./compatibility-engine.service";
import { SessionService } from "./session.service";

/** Finds catalog products that contain ingredients the user avoids. */
@Injectable({ providedIn: "root" })
export class AvoidedIngredientsService {
  private readonly catalog = inject(CatalogStoreService);
  private readonly engine = inject(CompatibilityEngineService);
  private readonly session = inject(SessionService);

  /** Warnings by product id. Products without a match are left out. */
  readonly warnings = computed(() => {
    const avoided = this.session.excludedAllergens();
    return new Map(
      this.catalog
        .products()
        .filter(({ detectedAllergens }) =>
          detectedAllergens.some((allergen) => avoided.includes(allergen)),
        )
        .map((product) => [
          product.id,
          this.engine.evaluateProduct(product, avoided),
        ]),
    );
  });
}
