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
        font-weight: 600;
      }
      .optional {
        color: var(--color-muted);
        font-size: 0.85rem;
        font-weight: 400;
      }
      .custom-entry {
        display: grid;
        gap: 0.65rem;
        margin-top: 0.5rem;
      }
      .custom-entry summary {
        padding: 0.65rem 0;
        color: var(--color-brand-dark);
        cursor: pointer;
        font-weight: 600;
      }
      .custom-entry label {
        display: grid;
        gap: 0.35rem;
        margin-bottom: 0.65rem;
        font-size: 0.9rem;
      }
      .custom-entry textarea {
        min-height: 5rem;
        resize: vertical;
      }
      .custom-entry .button {
        justify-self: start;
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
}
