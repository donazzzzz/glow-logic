import {
  Component,
  computed,
  EventEmitter,
  inject,
  input,
  Output,
} from "@angular/core";
import { Routine } from "../../core/models/routine.model";
import { AlternativeFinderService } from "../../core/services/alternative-finder.service";
import { CatalogStoreService } from "../../core/services/catalog-store.service";
import { CompatibilityEngineService } from "../../core/services/compatibility-engine.service";
import { SessionService } from "../../core/services/session.service";
import { ShelfStoreService } from "../../core/services/shelf-store.service";
import { WarningListComponent } from "../../shared/warning-list/warning-list.component";
import {
  AlternativeChoice,
  RoutineAlternativesComponent,
} from "./routine-alternatives.component";

/** Checks a routine and shows its warnings and the products that avoid them. */
@Component({
  selector: "glow-routine-diagnostics",
  standalone: true,
  imports: [WarningListComponent, RoutineAlternativesComponent],
  templateUrl: "./routine-diagnostics.component.html",
  styles: [
    `
      .diagnostics {
        padding: 1.25rem;
        border: 1px solid var(--color-border);
        border-radius: var(--radius);
        background: var(--color-surface);
      }
      h2 {
        margin-top: 0;
        font-family: var(--font-display);
        font-weight: 600;
      }
      .swap-status {
        margin: 1rem 0 0;
        font-weight: 700;
      }
      .swap-status:empty {
        margin: 0;
      }
      @media (max-width: 38rem) {
        .diagnostics {
          padding: 1rem;
        }
      }
    `,
  ],
})
export class RoutineDiagnosticsComponent {
  private readonly compatibilityEngine = inject(CompatibilityEngineService);
  private readonly alternativeFinder = inject(AlternativeFinderService);
  private readonly catalog = inject(CatalogStoreService);
  private readonly shelf = inject(ShelfStoreService);
  readonly session = inject(SessionService);

  readonly routine = input.required<Routine>();
  /** Shown after an alternative is swapped in. */
  readonly swapMessage = input("");
  @Output() readonly choose = new EventEmitter<AlternativeChoice>();

  /** Opened dates belong to the shelf, so the checks read them from there. */
  private readonly checkedRoutine = computed<Routine>(() => ({
    ...this.routine(),
    slots: this.routine().slots.map(({ step, product }) => {
      const owned = this.shelf
        .items()
        .find((item) => item.product.id === product?.id)?.product;
      return {
        step,
        product: product && { ...product, openedAt: owned?.openedAt },
      };
    }),
  }));
  readonly warnings = computed(() =>
    this.compatibilityEngine.evaluate(
      this.checkedRoutine(),
      this.session.excludedAllergens(),
    ),
  );
  /** Not offered while it is unknown which ingredients the user avoids. */
  readonly alternatives = computed(() =>
    this.session.preferencesLoadFailed() ||
    this.session.preferencesStatus() === "loading"
      ? []
      : this.alternativeFinder.find(
          this.checkedRoutine(),
          this.warnings(),
          this.catalog.products(),
          this.session.excludedAllergens(),
        ),
  );

  /** Swaps a product in and keeps the panel in the same place on screen. */
  useAlternative(
    choice: AlternativeChoice,
    panel: HTMLElement,
    status: HTMLElement,
  ): void {
    const top = panel.getBoundingClientRect().top;
    // The page updates the routine and redraws before emit() returns.
    this.choose.emit(choice);
    if (panel.isConnected) {
      window.scrollBy(0, panel.getBoundingClientRect().top - top);
    }
    status.focus({ preventScroll: true });
  }
}
