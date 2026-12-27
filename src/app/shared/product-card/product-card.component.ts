import { Component, ElementRef, inject, Input } from "@angular/core";
import { CompatibilityWarning } from "../../core/models/compatibility.model";
import { BASE_LABELS, Product } from "../../core/models/product.model";

/** Product summary. Put action buttons between the tags to show them inside. */
@Component({
  selector: "glow-product-card",
  standalone: true,
  host: {
    // Not on click: Safari on iPhone only sends that for buttons and links.
    "(document:pointerup)": "leaveAvoided($event.target)",
    "(focusout)": "leaveAvoided($event.relatedTarget)",
    "(document:keydown.escape)": "closeAvoided()",
  },
  templateUrl: "./product-card.component.html",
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
        border: 1px solid var(--card-line, var(--color-border));
        border-radius: var(--radius);
        background: var(--card-color, var(--color-surface));
      }
      .product-card:hover {
        border-color: var(--card-line-hover, var(--color-accent-light));
        box-shadow: 0 0.25rem 1rem rgb(17 34 27 / 8%);
      }
      @media (prefers-reduced-motion: no-preference) {
        .product-card:hover {
          transition:
            border-color 0.15s,
            box-shadow 0.15s;
        }
      }
      .category {
        text-transform: capitalize;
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
        position: relative;
        margin-top: 0.75rem;
        padding: 0 0.6rem;
        border: 1px solid var(--color-danger);
        border-radius: var(--radius);
        background: var(--color-danger-soft);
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
      /* Opens over the page, so the cards around it stay where they are. */
      .avoided-panel {
        position: absolute;
        z-index: 10;
        top: calc(100% + 0.35rem);
        right: -0.5rem;
        left: -0.5rem;
        display: grid;
        gap: 0.65rem;
        padding: 0.85rem;
        border: 1px solid var(--color-control-border);
        border-radius: var(--radius);
        background: var(--color-surface);
        box-shadow: 0 0.5rem 2rem rgb(17 34 27 / 22%);
      }
      .avoided-panel p {
        color: inherit;
        font-size: inherit;
      }
      .avoided-panel a {
        display: block;
        margin-top: 0.2rem;
      }
      /* Cards are too narrow for the text on a phone, so there the panel is
         placed on the page and is as wide as the screen. */
      @media (max-width: 600px) {
        .avoided {
          position: static;
        }
        .avoided-panel {
          top: auto;
          right: 1rem;
          left: 1rem;
          margin-top: 0.35rem;
        }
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
  private readonly card: HTMLElement = inject(ElementRef).nativeElement;

  /** Closes the panel when the user presses or moves the focus outside it. */
  leaveAvoided(next: EventTarget | null): void {
    const avoided = this.openPanel();
    if (avoided && next instanceof Node && !avoided.contains(next)) {
      avoided.open = false;
    }
  }

  /** Closes the panel, and keeps the focus if it was on a link inside it. */
  closeAvoided(): void {
    const avoided = this.openPanel();
    if (!avoided) return;
    if (avoided.contains(document.activeElement)) {
      avoided.querySelector("summary")?.focus();
    }
    avoided.open = false;
  }

  private openPanel(): HTMLDetailsElement | null {
    return this.card.querySelector<HTMLDetailsElement>(".avoided[open]");
  }
}
