import { Component, inject } from "@angular/core";
import { AvoidedIngredientsService } from "../../core/services/avoided-ingredients.service";
import { CatalogStoreService } from "../../core/services/catalog-store.service";
import { ShelfStoreService } from "../../core/services/shelf-store.service";
import { Product } from "../../core/models/product.model";
import { AsyncStateComponent } from "../../shared/async-state/async-state.component";
import { ProductCardComponent } from "../../shared/product-card/product-card.component";

/**
 * One popular catalog product per routine step, in routine order. Chosen by
 * hand from sales estimates and brand claims checked on 2026-12-26; see DEVLOG.
 */
export const TRENDING_PRODUCT_IDS: readonly string[] = [
  "skincare-023", // Cleanser: Vanicream Gentle Facial Cleanser
  "skincare-028", // Toner: The Ordinary Glycolic Acid 7%
  "skincare-043", // Serum: COSRX Advanced Snail 96 Mucin
  "skincare-067", // Eye cream: Beauty of Joseon Revive Eye Serum
  "skincare-080", // Moisturizer: CeraVe Moisturising Cream
  "skincare-098", // SPF: EltaMD UV Clear
  "makeup-001", // Primer: e.l.f. Power Grip Primer
  "makeup-024", // Foundation: Estée Lauder Double Wear
  "makeup-034", // Concealer: Catrice Under Eye Brightener
  "makeup-053", // Powder: Laura Mercier Translucent
  "makeup-063", // Blush: Rare Beauty Soft Pinch
  "makeup-083", // Bronzer: Benefit Hoola
  "makeup-100", // Eyes & brows: Maybelline Sky High
  "makeup-133", // Lips: Laneige Lip Sleeping Mask
  "makeup-090", // Setting spray: L'Oréal Infallible 3-Second
];

@Component({
  selector: "glow-trending",
  standalone: true,
  imports: [AsyncStateComponent, ProductCardComponent],
  template: `
    <section>
      <h1>Trending</h1>
      <p>Catalog spotlight based on the supplied product dataset.</p>

      @if (catalog.loading()) {
        <glow-async-state emptyMessage="Loading products..." />
      } @else if (catalog.loadError()) {
        <glow-async-state [emptyMessage]="catalog.loadError()" />
      } @else if (spotlight.length) {
        <div class="product-grid">
          @for (product of spotlight; track product.id) {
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
      } @else {
        <glow-async-state
          emptyMessage="No spotlight products are available yet."
        />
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
      p {
        color: var(--color-muted);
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
    `,
  ],
})
export class TrendingComponent {
  readonly catalog = inject(CatalogStoreService);
  readonly shelf = inject(ShelfStoreService);
  readonly avoided = inject(AvoidedIngredientsService);

  get spotlight(): Product[] {
    const products = this.catalog.products();
    return TRENDING_PRODUCT_IDS.flatMap(
      (id) => products.find((product) => product.id === id) ?? [],
    );
  }

  toggleShelf(product: Product): void {
    if (this.shelf.hasProduct(product.id)) {
      this.shelf.removeProduct(product.id);
    } else {
      this.shelf.addProduct(product);
    }
  }
}
