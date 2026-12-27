import { Component, computed, inject } from "@angular/core";
import { RouterLink } from "@angular/router";
import { CatalogStoreService } from "../../core/services/catalog-store.service";
import { RoutineStoreService } from "../../core/services/routine-store.service";
import { ShelfStoreService } from "../../core/services/shelf-store.service";

@Component({
  selector: "glow-home",
  standalone: true,
  imports: [RouterLink],
  templateUrl: "./home.component.html",
  styleUrls: ["./home-hero.css", "./home-dashboard.css"],
})
export class HomeComponent {
  readonly catalog = inject(CatalogStoreService);
  readonly shelf = inject(ShelfStoreService);
  readonly routineStore = inject(RoutineStoreService);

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
  readonly recentShelf = computed(() => this.shelf.items().slice(-3).reverse());
  readonly recentRoutines = computed(() =>
    this.routineStore.routines().slice(-3).reverse(),
  );
}
