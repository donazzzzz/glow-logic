import {
  Component,
  computed,
  EventEmitter,
  inject,
  input,
  Output,
} from "@angular/core";
import { Product } from "../../core/models/product.model";
import { RoutineStepMetadata } from "../../core/models/routine.model";
import { CatalogStoreService } from "../../core/services/catalog-store.service";

/** What the user typed under "Add a custom product". */
export interface CustomDraft {
  name: string;
  ingredients: string;
}

/** One step of the routine: a catalog product, a custom one, or nothing. */
@Component({
  selector: "glow-routine-step",
  standalone: true,
  templateUrl: "./routine-step.component.html",
  styles: [
    `
      :host {
        display: grid;
        align-content: start;
        gap: 0.4rem;
      }
      .step-label {
        position: relative;
        font-weight: 600;
      }
      /* Only for screen readers. The page already says steps are optional. */
      .optional {
        position: absolute;
        width: 1px;
        height: 1px;
        overflow: hidden;
        clip-path: inset(50%);
        white-space: nowrap;
      }
      .custom-entry {
        position: relative;
        margin-bottom: 0.5rem;
      }
      .custom-entry summary {
        display: flex;
        align-items: center;
        gap: 0.4rem;
        min-height: 2.75rem;
        color: var(--color-brand);
        cursor: pointer;
        font-size: 0.9rem;
        font-weight: 600;
        list-style: none;
      }
      .custom-entry summary::-webkit-details-marker {
        display: none;
      }
      .custom-entry summary::before {
        width: 0.8rem;
        font-size: 1.15rem;
        content: "+";
      }
      .custom-entry[open] summary::before {
        content: "−";
      }
      /* Opens over the page, so the steps around it stay where they are. */
      .custom-form {
        position: absolute;
        z-index: 10;
        top: 100%;
        right: 0;
        left: 0;
        display: grid;
        gap: 0.65rem;
        padding: 0.85rem;
        border: 1px solid var(--color-control-border);
        border-radius: var(--radius);
        background: var(--color-surface);
        box-shadow: 0 0.5rem 2rem rgb(17 34 27 / 22%);
      }
      .custom-form label {
        display: grid;
        gap: 0.35rem;
        font-size: 0.9rem;
      }
      .custom-form textarea {
        min-height: 5rem;
        resize: vertical;
      }
    `,
  ],
})
export class RoutineStepComponent {
  private readonly catalog = inject(CatalogStoreService);

  readonly step = input.required<RoutineStepMetadata>();
  /** The product in this step, or null when it is unassigned. */
  readonly product = input.required<Product | null>();
  readonly draft = input.required<CustomDraft>();
  @Output() readonly productChange = new EventEmitter<Product | null>();
  @Output() readonly draftChange = new EventEmitter<CustomDraft>();
  @Output() readonly useCustom = new EventEmitter<void>();

  readonly catalogProducts = computed(() =>
    this.catalog
      .products()
      .filter(({ routineStep }) => routineStep === this.step().step),
  );
  /** The assigned product when it is not in the catalog, such as a custom one. */
  readonly unlistedProduct = computed(() => {
    const product = this.product();
    return this.catalogProducts().some(({ id }) => id === product?.id)
      ? null
      : product;
  });

  selectProduct(id: string): void {
    this.productChange.emit(
      this.catalog.products().find((product) => product.id === id) ?? null,
    );
  }

  /** Closes the custom product form when the focus moves out of it. */
  leaveCustomEntry(entry: HTMLDetailsElement, next: EventTarget | null): void {
    if (next instanceof Node && !entry.contains(next)) entry.open = false;
  }
}
