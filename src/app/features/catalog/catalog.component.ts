import { Component, DestroyRef, inject, OnInit } from "@angular/core";
import { FormsModule } from "@angular/forms";
import { ActivatedRoute, Router } from "@angular/router";
import { takeUntilDestroyed } from "@angular/core/rxjs-interop";
import { CatalogStoreService } from "../../core/services/catalog-store.service";
import { AsyncStateComponent } from "../../shared/async-state/async-state.component";
import { ProductCardComponent } from "../../shared/product-card/product-card.component";
import { ShelfStoreService } from "../../core/services/shelf-store.service";

@Component({
  selector: "glow-catalog",
  standalone: true,
  imports: [FormsModule, AsyncStateComponent, ProductCardComponent],
  template: `
    <section>
      <h1>Product catalog</h1>
      <div class="filters">
        <div>
          <label for="catalog-search">Search products</label>
          <input
            id="catalog-search"
            type="search"
            [ngModel]="store.query()"
            (ngModelChange)="updateQuery($event)"
            placeholder="Name, brand, or category"
          />
        </div>
        <div>
          <label for="catalog-category">Category</label>
          <select
            id="catalog-category"
            [ngModel]="store.category()"
            (ngModelChange)="updateCategory($event)"
          >
            <option value="all">All categories</option>
            <option value="skincare">Skincare</option>
            <option value="makeup">Makeup</option>
          </select>
        </div>
        <div>
          <label for="catalog-tier">Price tier</label>
          <select
            id="catalog-tier"
            [ngModel]="store.tier()"
            (ngModelChange)="updateTier($event)"
          >
            <option value="all">All price tiers</option>
            <option value="drugstore">Drugstore</option>
            <option value="high-end">High-end</option>
            <option value="pharmacy">Pharmacy</option>
          </select>
        </div>
      </div>
      <p aria-live="polite">{{ store.filteredProducts.length }} products</p>
      @if (store.loading()) {
        <glow-async-state emptyMessage="Loading products..." />
      } @else if (store.loadError()) {
        <glow-async-state [emptyMessage]="store.loadError()" />
      } @else if (store.filteredProducts.length) {
        <div class="product-grid">
          @for (product of store.filteredProducts; track product.id) {
            <div>
              <glow-product-card [product]="product" />
              <button type="button" (click)="toggleShelf(product)">
                {{ shelf.hasProduct(product.id) ? "Remove from shelf" : "Add to shelf" }}
              </button>
            </div>
          }
        </div>
      } @else {
        <glow-async-state emptyMessage="No products match this filter yet." />
      }
    </section>
  `,
  styles: [
    `
      section {
        display: grid;
        gap: 0.75rem;
      }
      h1,
      p {
        margin: 0;
      }
      .filters {
        display: flex;
        flex-wrap: wrap;
        gap: 1rem;
      }
      .filters > div {
        display: grid;
        gap: 0.35rem;
      }
      input,
      select {
        min-width: 12rem;
        padding: 0.7rem 0.8rem;
        border: 1px solid #bac8c0;
        border-radius: 4px;
        background: #fff;
      }
      .product-grid {
        display: grid;
        grid-template-columns: repeat(auto-fit, minmax(13rem, 1fr));
        gap: 1rem;
        margin-top: 1rem;
      }
    `,
  ],
})
export class CatalogComponent implements OnInit {
  readonly store = inject(CatalogStoreService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);
  readonly shelf = inject(ShelfStoreService);

  ngOnInit(): void {
    this.route.queryParamMap
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((params) => {
        this.store.setQuery(params.get("q") ?? "");
        this.store.setCategory(params.get("category"));
        this.store.setTier(params.get("tier"));
      });
  }

  updateQuery(query: string): void {
    this.store.setQuery(query);
    this.updateUrl();
  }

  updateCategory(category: string): void {
    this.store.setCategory(category);
    this.updateUrl();
  }

  updateTier(tier: string): void {
    this.store.setTier(tier);
    this.updateUrl();
  }

  toggleShelf(product: Parameters<ShelfStoreService["addProduct"]>[0]): void {
    if (this.shelf.hasProduct(product.id)) {
      this.shelf.removeProduct(product.id);
    } else {
      this.shelf.addProduct(product);
    }
  }

  private updateUrl(): void {
    void this.router.navigate([], {
      relativeTo: this.route,
      queryParams: {
        q: this.store.query().trim() || null,
        category:
          this.store.category() === "all" ? null : this.store.category(),
        tier: this.store.tier() === "all" ? null : this.store.tier(),
      },
      queryParamsHandling: "merge",
      replaceUrl: true,
    });
  }
}
