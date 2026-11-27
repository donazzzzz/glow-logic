import { Component, Input } from '@angular/core';
import { Product } from '../../core/models/product.model';

@Component({
  selector: 'glow-product-card',
  standalone: true,
  template: `
    <article class="product-card">
      @if (product.imageUrl) {
        <img [src]="product.imageUrl" [alt]="product.name" />
      }
      <h2>{{ product.name }}</h2>
      <p>{{ product.brand }} · {{ product.category }}</p>
    </article>
  `,
  styles: [`
    .product-card { padding: 1rem; border: 1px solid #dfe5df; border-radius: 6px; background: #fff; }
    img { display: block; width: 100%; aspect-ratio: 4 / 3; object-fit: cover; }
    h2 { margin: 0.75rem 0 0.25rem; font-size: 1rem; }
    p { margin: 0; color: #53615c; }
  `]
})
export class ProductCardComponent {
  @Input({ required: true }) product!: Product;
}