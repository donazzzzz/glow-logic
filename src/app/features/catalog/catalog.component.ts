import { Component, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { CatalogStoreService } from '../../core/services/catalog-store.service';
import { AsyncStateComponent } from '../../shared/async-state/async-state.component';
import { ProductCardComponent } from '../../shared/product-card/product-card.component';

@Component({
  selector: 'glow-catalog',
  standalone: true,
  imports: [FormsModule, AsyncStateComponent, ProductCardComponent],
  template: `
    <section>
      <h1>Product catalog</h1>
      <label for="catalog-filter">Filter products</label>
      <input id="catalog-filter" type="search" [ngModel]="store.query()" (ngModelChange)="store.setQuery($event)" placeholder="Name, brand, or category" />
      @if (store.filteredProducts.length) {
        <div class="product-grid">
          @for (product of store.filteredProducts; track product.id) {
            <glow-product-card [product]="product" />
          }
        </div>
      } @else {
        <glow-async-state emptyMessage="No products match this filter yet." />
      }
    </section>
  `,
  styles: [`
    section { display: grid; gap: 0.75rem; }
    h1 { margin: 0; }
    input { width: min(100%, 28rem); padding: 0.7rem 0.8rem; border: 1px solid #bac8c0; border-radius: 4px; background: #fff; }
    .product-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(13rem, 1fr)); gap: 1rem; margin-top: 1rem; }
  `]
})
export class CatalogComponent {
  readonly store = inject(CatalogStoreService);
}