import { Component, Input } from "@angular/core";
import { CompatibilityWarning } from "../../core/models/compatibility.model";
import { BASE_LABELS, Product } from "../../core/models/product.model";

/** Product summary. Put action buttons between the tags to show them inside. */
@Component({
  selector: "glow-product-card",
  standalone: true,
  template: `
    <article class="product-card">
      @if (product.imageUrl) {
        <img [src]="product.imageUrl" [alt]="product.name" />
      }
      <p class="base">
        <span
          class="swatch"
          role="img"
          [class]="product.baseType"
          [attr.aria-label]="
            product.name + ' formula swatch, ' + baseLabels[product.baseType]
          "
        ></span>
        <span>{{ baseLabels[product.baseType] }}</span>
      </p>
      <h2>{{ product.name }}</h2>
      <p>{{ product.brand }} · {{ product.category }}</p>
      @if (!product.ingredientsRaw?.trim()) {
        <p class="ingredient-data-note" role="status">
          INCI data unavailable · ingredient checks limited.
        </p>
      }
      @if (warnings.length) {
        <details class="avoided">
          <summary>
            <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
              <path
                d="M12 3 2.8 20h18.4L12 3Zm0 5.2v5.6m0 3.2v.1"
                fill="none"
                stroke="currentColor"
                stroke-linecap="round"
                stroke-linejoin="round"
                stroke-width="1.8"
              />
            </svg>
            <span>
              <strong>{{ warnings[0].severityLabel }}</strong>
              Contains ingredients you avoid.
              <span class="more">See which</span>
            </span>
          </summary>
          @for (warning of warnings; track warning.id) {
            <p>
              {{ warning.explanation }}
              <a
                [href]="warning.sourceUrl"
                target="_blank"
                rel="noopener noreferrer"
                >Source: {{ warning.sourceLabel }}</a
              >
            </p>
          }
        </details>
      }
      <div class="actions"><ng-content /></div>
    </article>
  `,
  styles: [
    `
      :host {
        display: block;
        height: 100%;
      }
      .product-card {
        display: flex;
        flex-direction: column;
        height: 100%;
        padding: 1rem;
        border: 1px solid var(--color-border);
        border-radius: var(--radius);
        background: var(--color-surface);
      }
      img {
        display: block;
        width: 100%;
        margin-bottom: 0.75rem;
        aspect-ratio: 4 / 3;
        object-fit: cover;
        border-radius: var(--radius);
      }
      h2 {
        margin: 0.6rem 0 0.25rem;
        font-size: 1rem;
        line-height: 1.3;
        overflow-wrap: anywhere;
      }
      p {
        margin: 0;
        color: var(--color-muted);
        font-size: 0.9rem;
      }
      .base {
        display: flex;
        align-items: center;
        gap: 0.45rem;
        font-size: 0.78rem;
      }
      .swatch {
        flex-shrink: 0;
        width: 1.1rem;
        height: 1.1rem;
        border: 1px solid var(--color-control-border);
        border-radius: 50%;
      }
      .water {
        background: #a9d0dd;
      }
      .silicone {
        background: #c4557d;
      }
      .oil {
        background: #e8c06a;
      }
      .unknown {
        background: repeating-linear-gradient(
          45deg,
          #fff 0 3px,
          var(--color-border-strong) 3px 5px
        );
      }
      .ingredient-data-note {
        margin-top: 0.75rem;
      }
      .avoided {
        margin-top: 0.75rem;
        padding: 0 0.6rem;
        border: 1px solid var(--color-danger);
        border-radius: var(--radius);
        background: #fbe3df;
        font-size: 0.85rem;
        overflow-wrap: anywhere;
      }
      .avoided summary {
        display: flex;
        align-items: center;
        gap: 0.5rem;
        min-height: 2.75rem;
        padding: 0.4rem 0;
        cursor: pointer;
      }
      .avoided svg {
        flex-shrink: 0;
        width: 1.25rem;
        height: 1.25rem;
        color: var(--color-danger);
      }
      .avoided strong {
        display: block;
        color: var(--color-danger);
      }
      .avoided .more {
        text-decoration: underline;
      }
      .avoided p {
        margin-bottom: 0.6rem;
        color: inherit;
        font-size: inherit;
      }
      .avoided a {
        display: block;
      }
      .actions {
        display: grid;
        margin-top: auto;
        padding-top: 0.9rem;
      }
    `,
  ],
})
export class ProductCardComponent {
  @Input({ required: true }) product!: Product;
  /** Matches with the ingredients the user avoids. */
  @Input() warnings: readonly CompatibilityWarning[] = [];
  readonly baseLabels = BASE_LABELS;
}
