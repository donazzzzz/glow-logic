import { Component, inject } from '@angular/core';
import { CatalogStoreService } from '../../core/services/catalog-store.service';
import { ShelfStoreService } from '../../core/services/shelf-store.service';
import { Product } from '../../core/models/product.model';
import { AsyncStateComponent } from '../../shared/async-state/async-state.component';
import { ProductCardComponent } from '../../shared/product-card/product-card.component';

@Component({
  selector: 'glow-trending',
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
            <div>
              <glow-product-card [product]="product" />
              <button type="button" (click)="toggleShelf(product)">
                {{ shelf.hasProduct(product.id) ? 'Remove from shelf' : 'Add to shelf' }}
              </button>
            </div>
          }
        </div>
      } @else {
        <glow-async-state emptyMessage="No spotlight products are available yet." />
      }
    </section>
  `,
  styles: [`
    section { display: grid; gap: 0.75rem; }
    h1, p { margin: 0; }
    .product-grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(13rem, 1fr));
      gap: 1rem;
      margin-top: 1rem;
    }
  `]
})
export class TrendingComponent {
  readonly catalog = inject(CatalogStoreService);
  readonly shelf = inject(ShelfStoreService);

  get spotlight(): Product[] {
    return this.catalog.products().filter((product) => product.category === 'skincare').slice(0, 12);
  }

  toggleShelf(product: Product): void {
    if (this.shelf.hasProduct(product.id)) {
      this.shelf.removeProduct(product.id);
    } else {
      this.shelf.addProduct(product);
    }
  }
}
