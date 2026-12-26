import { Component, DestroyRef, inject, OnInit, signal } from "@angular/core";
import { FormsModule } from "@angular/forms";
import { ActivatedRoute, Router, RouterLink } from "@angular/router";
import { takeUntilDestroyed } from "@angular/core/rxjs-interop";
import { CatalogStoreService } from "../../core/services/catalog-store.service";
import { AvoidedIngredientsService } from "../../core/services/avoided-ingredients.service";
import { SessionService } from "../../core/services/session.service";
import { AsyncStateComponent } from "../../shared/async-state/async-state.component";
import { ProductCardComponent } from "../../shared/product-card/product-card.component";
import { ShelfStoreService } from "../../core/services/shelf-store.service";

const PAGE_SIZE = 24;

@Component({
  selector: "glow-catalog",
  standalone: true,
  imports: [FormsModule, RouterLink, AsyncStateComponent, ProductCardComponent],
  template: `
    <section>
      <h1>Product catalog</h1>
      <div class="filters">
        <div class="search">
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
        @if (store.category() === "skincare") {
          <div>
            <label for="catalog-skincare-step">Skincare step</label>
            <select
              id="catalog-skincare-step"
              [ngModel]="store.skincareStep()"
              (ngModelChange)="updateSkincareStep($event)"
            >
              <option value="all">All skincare steps</option>
              <option value="makeup-remover">Makeup Remover</option>
              <option value="cleanser">Cleanser</option>
              <option value="toner">Toner</option>
              <option value="serum">Serum</option>
              <option value="eye-cream">Eye Cream</option>
              <option value="moisturizer">Moisturizer</option>
              <option value="spf">SPF</option>
            </select>
          </div>
        }
        @if (store.category() === "makeup") {
          <div>
            <label for="catalog-makeup-step">Makeup step</label>
            <select
              id="catalog-makeup-step"
              [ngModel]="store.makeupStep()"
              (ngModelChange)="updateMakeupStep($event)"
            >
              <option value="all">All makeup steps</option>
              <option value="primer">Primer</option>
              <option value="foundation">Foundation</option>
              <option value="concealer">Concealer</option>
              <option value="powder">Powder</option>
              <option value="blush">Blush</option>
              <option value="bronzer">Bronzer</option>
              <option value="eyes-brows">Eyes & Brows</option>
              <option value="lips">Lips</option>
              <option value="setting-spray">Setting Spray</option>
            </select>
          </div>
        }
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
          </select>
        </div>
        <div>
          <label for="catalog-base">Base</label>
          <select
            id="catalog-base"
            [ngModel]="store.base()"
            (ngModelChange)="updateBase($event)"
          >
            <option value="all">All bases</option>
            <option value="water">Water-Based</option>
            <option value="silicone">Silicone-Based</option>
            <option value="oil">Oil-Based</option>
          </select>
        </div>
        <label class="allergy-safe">
          <input
            id="catalog-allergy-safe"
            type="checkbox"
            [ngModel]="store.allergySafe()"
            (ngModelChange)="updateAllergySafe($event)"
          />
          Hide products with ingredients I avoid
        </label>
        @if (store.allergySafe()) {
          <p class="allergy-note" role="status">
            @if (session.preferencesLoadFailed()) {
              The ingredients you avoid could not be loaded, so nothing is
              hidden. <a routerLink="/profile">Try again</a> in your profile.
            } @else if (session.preferencesStatus() === "loading") {
              Loading the ingredients you avoid...
            } @else if (!session.excludedAllergens().length) {
              Nothing is hidden yet.
              <a routerLink="/profile">Choose ingredients to avoid</a> in your
              profile.
            } @else {
              Based on the listed ingredients. Check the packaging too.
            }
          </p>
        }
      </div>
      <p class="count" aria-live="polite">
        {{ store.filteredProducts.length }} products
      </p>
      @if (store.loading()) {
        <glow-async-state emptyMessage="Loading products..." />
      } @else if (store.loadError()) {
        <glow-async-state
          [error]="store.loadError()"
          (retry)="store.loadSeedProducts()"
        />
      } @else if (store.filteredProducts.length) {
        <div class="product-grid">
          @for (
            product of store.filteredProducts.slice(0, visibleCount());
            track product.id
          ) {
            <glow-product-card
              [product]="product"
              [warnings]="avoided.warnings().get(product.id) ?? []"
            >
              <button
                type="button"
                class="button"
                [class.secondary]="shelf.hasProduct(product.id)"
                [attr.aria-label]="
                  (shelf.hasProduct(product.id)
                    ? 'Remove from shelf: '
                    : 'Add to shelf: ') + product.name
                "
                (click)="toggleShelf(product)"
              >
                {{
                  shelf.hasProduct(product.id)
                    ? "Remove from shelf"
                    : "Add to shelf"
                }}
              </button>
            </glow-product-card>
          }
        </div>
        @if (store.filteredProducts.length > visibleCount()) {
          <div class="show-more">
            <p>
              Showing {{ visibleCount() }} of
              {{ store.filteredProducts.length }}
            </p>
            <button type="button" class="button secondary" (click)="showMore()">
              Show more products
            </button>
          </div>
        }
      } @else {
        <glow-async-state emptyMessage="No products match this filter yet." />
      }
    </section>
  `,
  styles: [
    `
      section {
        display: grid;
        gap: 1rem;
      }
      h1,
      p {
        margin: 0;
      }
      .filters {
        display: flex;
        flex-wrap: wrap;
        gap: 1rem;
        padding: 1rem;
        border: 1px solid var(--color-border);
        border-radius: var(--radius);
        background: var(--color-surface);
      }
      .filters > div {
        display: grid;
        flex: 1 1 10rem;
        gap: 0.35rem;
        min-width: 0;
      }
      .filters > .search {
        flex: 2 1 18rem;
      }
      label {
        font-size: 0.85rem;
        font-weight: 700;
      }
      .filters > .allergy-safe {
        display: flex;
        flex: 1 0 100%;
        align-items: center;
        gap: 0.65rem;
        min-height: 2.75rem;
        cursor: pointer;
      }
      .allergy-safe input {
        flex-shrink: 0;
        width: 1.2rem;
        height: 1.2rem;
        margin: 0;
        accent-color: var(--color-brand-dark);
      }
      .allergy-note {
        flex: 1 0 100%;
        color: var(--color-muted);
        font-size: 0.9rem;
      }
      .count,
      .show-more p {
        color: var(--color-muted);
      }
      .show-more {
        display: grid;
        justify-items: center;
        gap: 0.75rem;
        padding-top: 1rem;
      }
      .product-grid {
        display: grid;
        grid-template-columns: repeat(auto-fill, minmax(14rem, 1fr));
        gap: 1rem;
      }
      @media (max-width: 600px) {
        .product-grid {
          grid-template-columns: repeat(auto-fill, minmax(10rem, 1fr));
          gap: 0.75rem;
        }
      }
      @media (max-width: 600px) {
        .filters > div {
          flex-basis: 7rem;
        }
        .filters > .search {
          flex-basis: 100%;
        }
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
  readonly session = inject(SessionService);
  readonly avoided = inject(AvoidedIngredientsService);
  readonly visibleCount = signal(PAGE_SIZE);

  ngOnInit(): void {
    this.route.queryParamMap
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((params) => {
        this.visibleCount.set(PAGE_SIZE);
        this.store.setQuery(params.get("q") ?? "");
        this.store.setCategory(params.get("category"));
        this.store.setTier(params.get("tier"));
        this.store.setBase(params.get("base"));
        this.store.setAllergySafe(params.get("allergySafe") === "true");
        this.store.setSkincareStep(params.get("skincareStep"));
        this.store.setMakeupStep(params.get("makeupStep"));
      });
  }

  showMore(): void {
    this.visibleCount.update((count) => count + PAGE_SIZE);
  }

  updateQuery(query: string): void {
    this.store.setQuery(query);
    this.updateUrl();
  }

  updateCategory(category: string): void {
    this.store.setCategory(category);
    this.updateUrl();
  }

  updateSkincareStep(step: string): void {
    this.store.setSkincareStep(step);
    this.updateUrl();
  }

  updateMakeupStep(step: string): void {
    this.store.setMakeupStep(step);
    this.updateUrl();
  }

  updateTier(tier: string): void {
    this.store.setTier(tier);
    this.updateUrl();
  }

  updateBase(base: string): void {
    this.store.setBase(base);
    this.updateUrl();
  }

  updateAllergySafe(allergySafe: boolean): void {
    this.store.setAllergySafe(allergySafe);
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
        base: this.store.base() === "all" ? null : this.store.base(),
        allergySafe: this.store.allergySafe() ? true : null,
        skincareStep:
          this.store.category() === "skincare" &&
          this.store.skincareStep() !== "all"
            ? this.store.skincareStep()
            : null,
        makeupStep:
          this.store.category() === "makeup" &&
          this.store.makeupStep() !== "all"
            ? this.store.makeupStep()
            : null,
      },
      queryParamsHandling: "merge",
      replaceUrl: true,
    });
  }
}
