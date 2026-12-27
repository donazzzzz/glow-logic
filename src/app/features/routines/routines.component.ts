import {
  ChangeDetectorRef,
  Component,
  computed,
  inject,
  signal,
} from "@angular/core";
import { FormsModule } from "@angular/forms";
import { AlternativeFinderService } from "../../core/services/alternative-finder.service";
import { CompatibilityEngineService } from "../../core/services/compatibility-engine.service";
import { CatalogStoreService } from "../../core/services/catalog-store.service";
import { InciParserService } from "../../core/services/inci-parser.service";
import { SessionService } from "../../core/services/session.service";
import { RoutineStoreService } from "../../core/services/routine-store.service";
import { ShelfStoreService } from "../../core/services/shelf-store.service";
import { Product } from "../../core/models/product.model";
import {
  MAKEUP_STEP_METADATA,
  Routine,
  RoutinePeriod,
  RoutineSlot,
  RoutineStep,
  SKINCARE_STEP_METADATA,
} from "../../core/models/routine.model";
import { AsyncStateComponent } from "../../shared/async-state/async-state.component";
import { WarningListComponent } from "../../shared/warning-list/warning-list.component";
import { RoutineAlternativesComponent } from "./routine-alternatives.component";
import { RoutineSheetComponent } from "./routine-sheet.component";

@Component({
  selector: "glow-routines",
  standalone: true,
  imports: [
    FormsModule,
    AsyncStateComponent,
    WarningListComponent,
    RoutineAlternativesComponent,
    RoutineSheetComponent,
  ],
  host: { "(window:afterprint)": "printedRoutine.set(null)" },
  templateUrl: "./routines.component.html",
  styles: [
    `
      :host {
        display: block;
      }
      .routine-builder {
        display: grid;
        gap: 1.5rem;
      }
      .page-header p:last-child {
        margin: 0.75rem 0 0;
        color: var(--color-muted);
      }
      .routine-form,
      .diagnostics,
      .saved-routines {
        padding: 1.25rem;
        border: 1px solid var(--color-border);
        border-radius: var(--radius);
        background: var(--color-surface);
      }
      .page-header h1,
      .page-header p,
      h2,
      .section-hint {
        margin-top: 0;
      }
      h2 {
        font-family: var(--font-display);
        font-weight: 600;
      }
      .routine-form {
        display: grid;
        gap: 1.25rem;
      }
      .swap-status {
        margin: 1rem 0 0;
        font-weight: 700;
      }
      .swap-status:empty {
        margin: 0;
      }
      .routine-details,
      .step-grid {
        display: grid;
        grid-template-columns: repeat(auto-fit, minmax(14rem, 1fr));
        gap: 1rem;
      }
      fieldset {
        min-width: 0;
        padding: 1rem;
        border: 1px solid var(--color-border);
        border-radius: var(--radius);
      }
      legend {
        padding: 0 0.35rem;
        font-weight: 700;
      }
      .section-hint {
        color: var(--color-muted);
        font-size: 0.9rem;
      }
      .step-slot,
      .routine-details label {
        display: grid;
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
        font-size: 0.9rem;
      }
      .custom-entry textarea {
        min-height: 5rem;
        resize: vertical;
      }
      .routine-form > .button,
      .custom-entry .button {
        justify-self: start;
      }
      .editing-note {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        justify-content: space-between;
        gap: 0.75rem;
        padding: 0.85rem;
        border-left: 4px solid var(--color-brand-dark);
        border-radius: var(--radius);
        background: var(--color-accent-soft);
      }
      .editing-note p {
        margin: 0;
      }
      .saved-routines li {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        justify-content: space-between;
        gap: 0.75rem;
        padding-bottom: 0.75rem;
        border-bottom: 1px solid var(--color-border);
      }
      .routine-summary {
        min-width: 0;
        overflow-wrap: anywhere;
      }
      .routine-actions {
        display: flex;
        flex-wrap: wrap;
        gap: 0.5rem;
      }
      .empty-catalog {
        padding: 0.85rem;
        border-left: 4px solid var(--color-brand-dark);
        border-radius: var(--radius);
        background: var(--color-accent-soft);
      }
      .saved-routines ul {
        display: grid;
        gap: 0.75rem;
        margin: 0;
        padding: 0;
        list-style: none;
      }
      @media print {
        .not-printed {
          display: none;
        }
      }
      @media (max-width: 38rem) {
        .routine-form,
        .diagnostics,
        .saved-routines {
          padding: 1rem;
        }
      }
    `,
  ],
})
export class RoutinesComponent {
  readonly catalog = inject(CatalogStoreService);
  private readonly compatibilityEngine = inject(CompatibilityEngineService);
  private readonly alternativeFinder = inject(AlternativeFinderService);
  private readonly inciParser = inject(InciParserService);
  readonly routineStore = inject(RoutineStoreService);
  private readonly shelf = inject(ShelfStoreService);
  readonly session = inject(SessionService);
  private readonly changeDetector = inject(ChangeDetectorRef);
  private customProductCounter = 0;

  readonly skincareSteps = SKINCARE_STEP_METADATA;
  readonly makeupSteps = MAKEUP_STEP_METADATA;
  readonly routineName = signal("");
  readonly period = signal<RoutinePeriod>("am");
  readonly slots = signal<RoutineSlot[]>(this.fillSlots());
  readonly editingId = signal<string | null>(null);
  readonly editingRoutine = computed(() =>
    this.savedRoutines().find(({ id }) => id && id === this.editingId()),
  );
  readonly savedRoutines = this.routineStore.routines;
  readonly saveMessage = signal("");
  readonly saving = signal(false);
  readonly listMessage = signal("");
  readonly printedRoutine = signal<Routine | null>(null);
  readonly swapMessage = signal("");
  readonly customDrafts = signal<
    Partial<Record<RoutineStep, { name: string; ingredients: string }>>
  >({});
  readonly assignedProductCount = computed(
    () => this.slots().filter((slot) => slot.product !== null).length,
  );
  readonly canSave = computed(
    () =>
      this.routineName().trim().length > 0 && this.assignedProductCount() > 0,
  );
  readonly currentRoutine = computed<Routine>(() => ({
    id: this.editingId() ?? undefined,
    name: this.routineName().trim(),
    period: this.period(),
    slots: this.slots(),
  }));
  private readonly checkedRoutine = computed<Routine>(() => ({
    ...this.currentRoutine(),
    slots: this.slotsWithOpenedDates(),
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

  /** Opened dates belong to the shelf, so routines read them from there. */
  private readonly slotsWithOpenedDates = computed(() =>
    this.slots().map(({ step, product }) => {
      const owned = this.shelf
        .items()
        .find((item) => item.product.id === product?.id)?.product;
      return {
        step,
        product: product && { ...product, openedAt: owned?.openedAt },
      };
    }),
  );

  /** The form contents when it was last empty, loaded or saved. */
  private cleanForm = JSON.stringify(this.currentRoutine());

  productsForStep(step: RoutineStep): Product[] {
    return this.catalog
      .products()
      .filter((product) => product.routineStep === step);
  }

  selectedProductId(step: RoutineStep): string {
    return this.slots().find((slot) => slot.step === step)?.product?.id ?? "";
  }

  /** An assigned product that is not in the catalog, such as a custom one. */
  unlistedProduct(step: RoutineStep): Product | null {
    const product = this.slots().find((slot) => slot.step === step)?.product;
    return product &&
      !this.productsForStep(step).some(({ id }) => id === product.id)
      ? product
      : null;
  }

  setSlotProduct(step: RoutineStep, event: Event): void {
    const target = event.target;
    if (!(target instanceof HTMLSelectElement)) return;
    const product =
      this.catalog.products().find((item) => item.id === target.value) ?? null;
    this.assignProduct(step, product);
  }

  /** Swaps a product in and keeps the panel in the same place on screen. */
  useAlternative(
    step: RoutineStep,
    product: Product,
    panel?: HTMLElement,
  ): void {
    const top = panel?.getBoundingClientRect().top ?? 0;
    this.assignProduct(step, product);
    this.swapMessage.set(
      `${product.name} is now in this routine. Save the routine to keep it.`,
    );
    this.changeDetector.detectChanges();
    if (panel?.isConnected) {
      window.scrollBy(0, panel.getBoundingClientRect().top - top);
    }
  }

  private assignProduct(step: RoutineStep, product: Product | null): void {
    this.slots.update((slots) =>
      slots.map((slot) => (slot.step === step ? { ...slot, product } : slot)),
    );
    this.saveMessage.set("");
    this.swapMessage.set("");
  }

  customName(step: RoutineStep): string {
    return this.customDrafts()[step]?.name ?? "";
  }

  customIngredients(step: RoutineStep): string {
    return this.customDrafts()[step]?.ingredients ?? "";
  }

  setCustomDraft(
    step: RoutineStep,
    field: "name" | "ingredients",
    event: Event,
  ): void {
    const target = event.target;
    if (!(
      target instanceof HTMLInputElement ||
      target instanceof HTMLTextAreaElement
    )) {
      return;
    }

    this.customDrafts.update((drafts) => ({
      ...drafts,
      [step]: {
        name: drafts[step]?.name ?? "",
        ingredients: drafts[step]?.ingredients ?? "",
        [field]: target.value,
      },
    }));
  }

  assignCustomProduct(step: RoutineStep): void {
    const draft = this.customDrafts()[step];
    if (!draft?.name.trim()) return;

    const ingredientsRaw = draft.ingredients.trim() || null;
    const parsed = this.inciParser.parse(ingredientsRaw);
    const product: Product = {
      id: `custom-${++this.customProductCounter}`,
      name: draft.name.trim(),
      brand: "Custom",
      category: step,
      routineStep: step,
      baseType: parsed.baseType,
      ingredientsRaw,
      dataSource: "User-entered (unverified)",
      detectedActives: parsed.actives,
      detectedAllergens: parsed.allergens,
    };

    this.assignProduct(step, product);
  }

  async saveRoutine(): Promise<void> {
    if (!this.canSave() || this.saving()) return;
    this.saveMessage.set("");
    this.swapMessage.set("");
    this.listMessage.set("");
    this.saving.set(true);
    const routine = this.currentRoutine();
    const saved = await this.routineStore.save(routine);
    this.saving.set(false);
    if (!saved) return;

    if (routine.id) this.resetForm();
    else this.cleanForm = JSON.stringify(routine);
    this.saveMessage.set(
      this.session.isAuthenticated()
        ? "Routine saved to your account."
        : "Routine saved for this browser session. Sign in to sync.",
    );
  }

  editRoutine(routine: Routine, nameInput?: HTMLInputElement): void {
    if (
      JSON.stringify(this.currentRoutine()) !== this.cleanForm &&
      !confirm("Discard the unsaved changes in the routine form?")
    ) {
      return;
    }

    this.loadForm(routine);
    nameInput?.scrollIntoView?.({ block: "center" });
    nameInput?.focus({ preventScroll: true });
  }

  async deleteRoutine(routine: Routine): Promise<void> {
    if (
      !routine.id ||
      !confirm(`Delete the routine "${routine.name}"? This cannot be undone.`)
    ) {
      return;
    }

    this.listMessage.set("");
    const removed = await this.routineStore.remove(routine.id);
    if (!removed) return;
    if (this.editingId() === routine.id) this.resetForm();
    this.listMessage.set(`Deleted "${routine.name}".`);
  }

  /** Shows the paper version, which the page needs before printing starts. */
  printRoutine(routine: Routine): void {
    this.printedRoutine.set(routine);
    this.changeDetector.detectChanges();
    window.print();
  }

  resetForm(): void {
    this.loadForm({ name: "", period: "am", slots: [] });
  }

  private loadForm(routine: Routine): void {
    const slots = this.fillSlots(routine.slots);
    const drafts: ReturnType<typeof this.customDrafts> = {};
    for (const { step, product } of slots) {
      if (product?.dataSource !== "User-entered (unverified)") continue;
      drafts[step] = {
        name: product.name,
        ingredients: product.ingredientsRaw ?? "",
      };
      // Keep ids of newly added custom products different from saved ones.
      this.customProductCounter = Math.max(
        this.customProductCounter,
        Number(product.id.replace("custom-", "")) || 0,
      );
    }

    this.editingId.set(routine.id ?? null);
    this.routineName.set(routine.name);
    this.period.set(routine.period);
    this.slots.set(slots);
    this.customDrafts.set(drafts);
    this.saveMessage.set("");
    this.swapMessage.set("");
    this.listMessage.set("");
    this.cleanForm = JSON.stringify(this.currentRoutine());
  }

  /** One slot per step, using current catalog data for saved products. */
  private fillSlots(saved: readonly RoutineSlot[] = []): RoutineSlot[] {
    return [...SKINCARE_STEP_METADATA, ...MAKEUP_STEP_METADATA].map(
      ({ step }) => {
        const product = saved.find((slot) => slot.step === step)?.product;
        return {
          step,
          product:
            this.catalog.products().find(({ id }) => id === product?.id) ??
            product ??
            null,
        };
      },
    );
  }
}
