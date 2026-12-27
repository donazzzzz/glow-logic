import { Component, computed, inject } from "@angular/core";
import { RouterLink } from "@angular/router";
import { Product } from "../../core/models/product.model";
import { AvoidedIngredientsService } from "../../core/services/avoided-ingredients.service";
import { CatalogStoreService } from "../../core/services/catalog-store.service";
import { RoutineStoreService } from "../../core/services/routine-store.service";
import {
  formatDay,
  USE_BY_LABELS,
  useByDay,
  useByStatus,
} from "../../core/services/shelf-life";
import { ShelfStoreService } from "../../core/services/shelf-store.service";
import { ProductCardComponent } from "../../shared/product-card/product-card.component";
import { TRENDING_PRODUCT_IDS } from "../trending/trending.component";

@Component({
  selector: "glow-home",
  standalone: true,
  imports: [RouterLink, ProductCardComponent],
  templateUrl: "./home.component.html",
  styleUrls: [
    "./home-hero.css",
    "./home-dashboard.css",
    "./home-sections.css",
    "../../shared/product-card/shelf-button.css",
    "../../shared/use-by-tag.css",
  ],
})
export class HomeComponent {
  readonly catalog = inject(CatalogStoreService);
  readonly shelf = inject(ShelfStoreService);
  readonly routineStore = inject(RoutineStoreService);
  readonly avoided = inject(AvoidedIngredientsService);

  readonly productCount = computed(() => this.catalog.products().length);
  readonly shelfCount = computed(() =>
    this.shelf.loadStatus() === "ready" ? this.shelf.items().length : "–",
  );
  readonly routineCount = computed(() =>
    this.routineStore.loadStatus() === "ready"
      ? this.routineStore.routines().length
      : "–",
  );
  readonly ingredientCount = computed(
    () =>
      this.catalog
        .products()
        .filter((product) => product.ingredientsRaw?.trim()).length,
  );
  readonly coveragePercent = computed(() =>
    this.productCount()
      ? Math.round((this.ingredientCount() / this.productCount()) * 100)
      : 0,
  );
  readonly recentShelf = computed(() => this.shelf.items().slice().reverse());
  readonly recentRoutines = computed(() =>
    this.routineStore.routines().slice().reverse(),
  );
  /** The three shelf products with the closest use-by dates. */
  readonly useFirst = computed(() =>
    this.shelf
      .items()
      .flatMap(({ id, product }) => {
        const useBy = useByDay(product);
        return useBy
          ? [{ id, product, useBy, status: useByStatus(useBy) }]
          : [];
      })
      .sort((a, b) => a.useBy.localeCompare(b.useBy))
      .slice(0, 3),
  );
  readonly formatDay = formatDay;
  readonly useByLabels = USE_BY_LABELS;

  readonly trending = computed(() =>
    TRENDING_PRODUCT_IDS.flatMap(
      (id) =>
        this.catalog.products().find((product) => product.id === id) ?? [],
    ),
  );

  toggleShelf(product: Product): void {
    if (this.shelf.hasProduct(product.id)) this.shelf.removeProduct(product.id);
    else this.shelf.addProduct(product);
  }
}
