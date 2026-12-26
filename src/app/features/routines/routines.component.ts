import { Component, computed, inject, signal } from "@angular/core";
import { FormsModule } from "@angular/forms";
import { CompatibilityEngineService } from "../../core/services/compatibility-engine.service";
import { CatalogStoreService } from "../../core/services/catalog-store.service";
import { InciParserService } from "../../core/services/inci-parser.service";
import { SessionService } from "../../core/services/session.service";
import { RoutineStoreService } from "../../core/services/routine-store.service";
import { Product } from "../../core/models/product.model";
import {
  MAKEUP_STEP_METADATA,
  Routine,
  RoutinePeriod,
  RoutineSlot,
  RoutineStep,
  SKINCARE_STEP_METADATA,
} from "../../core/models/routine.model";

@Component({
  selector: "glow-routines",
  standalone: true,
  imports: [FormsModule],
  template: `
    <section class="routine-builder" aria-labelledby="routine-title">
      <header class="page-header">
        <p class="eyebrow">Plan your layers</p>
        <h1 id="routine-title">Routine Builder</h1>
        <p>Choose only the products you use. Every routine slot is optional.</p>
      </header>

      <form
        class="routine-form"
        (submit)="$event.preventDefault(); saveRoutine()"
      >
        <div class="routine-details">
          <label>
            Routine name
            <input
              type="text"
              name="routineName"
              [ngModel]="routineName()"
              (ngModelChange)="routineName.set($event)"
              placeholder="For example, Weekday morning"
              required
            />
          </label>

          <label>
            Time of day
            <select
              name="routinePeriod"
              [ngModel]="period()"
              (ngModelChange)="period.set($event)"
            >
              <option value="am">Morning</option>
              <option value="pm">Evening</option>
            </select>
          </label>
        </div>

        <fieldset>
          <legend>Skincare steps</legend>
          <p class="section-hint">
            Leave any step unassigned if you do not use it.
          </p>
          <div class="step-grid">
            @for (step of skincareSteps; track step.step) {
              <div class="step-slot">
                <label class="step-label" [attr.for]="'step-' + step.step">
                  {{ step.label }} <span class="optional">(optional)</span>
                </label>
                <select
                  [id]="'step-' + step.step"
                  [attr.aria-label]="step.label + ' product (optional)'"
                  [value]="selectedProductId(step.step)"
                  (change)="setSlotProduct(step.step, $event)"
                >
                  <option value="">Unassigned</option>
                  @for (
                    product of productsForStep(step.step);
                    track product.id
                  ) {
                    <option [value]="product.id">
                      {{ product.name }} · {{ product.brand }}
                    </option>
                  }
                </select>
                <details class="custom-entry">
                  <summary>Add a custom product</summary>
                  <label>
                    Product name
                    <input
                      type="text"
                      [value]="customName(step.step)"
                      (input)="setCustomDraft(step.step, 'name', $event)"
                    />
                  </label>
                  <label>
                    Ingredients (optional)
                    <textarea
                      [value]="customIngredients(step.step)"
                      (input)="setCustomDraft(step.step, 'ingredients', $event)"
                    ></textarea>
                  </label>
                  <button
                    type="button"
                    [disabled]="!customName(step.step).trim()"
                    (click)="assignCustomProduct(step.step)"
                  >
                    Use custom {{ step.label }} product
                  </button>
                </details>
              </div>
            }
          </div>
        </fieldset>

        <fieldset>
          <legend>Makeup steps</legend>
          <p class="section-hint">
            Eyes & Brows and Lips come before the optional final Setting Spray
            step.
          </p>
          <div class="step-grid makeup-grid">
            @for (step of makeupSteps; track step.step) {
              <div class="step-slot">
                <label class="step-label" [attr.for]="'step-' + step.step">
                  {{ step.label }} <span class="optional">(optional)</span>
                </label>
                <select
                  [id]="'step-' + step.step"
                  [attr.aria-label]="step.label + ' product (optional)'"
                  [value]="selectedProductId(step.step)"
                  (change)="setSlotProduct(step.step, $event)"
                >
                  <option value="">Unassigned</option>
                  @for (
                    product of productsForStep(step.step);
                    track product.id
                  ) {
                    <option [value]="product.id">
                      {{ product.name }} · {{ product.brand }}
                    </option>
                  }
                </select>
                <details class="custom-entry">
                  <summary>Add a custom product</summary>
                  <label>
                    Product name
                    <input
                      type="text"
                      [value]="customName(step.step)"
                      (input)="setCustomDraft(step.step, 'name', $event)"
                    />
                  </label>
                  <label>
                    Ingredients (optional)
                    <textarea
                      [value]="customIngredients(step.step)"
                      (input)="setCustomDraft(step.step, 'ingredients', $event)"
                    ></textarea>
                  </label>
                  <button
                    type="button"
                    [disabled]="!customName(step.step).trim()"
                    (click)="assignCustomProduct(step.step)"
                  >
                    Use custom {{ step.label }} product
                  </button>
                </details>
              </div>
            }
          </div>
        </fieldset>

        @if (catalog.products().length === 0) {
          <p class="empty-catalog" role="status">
            No catalog products are available yet. Use “Add a custom product” in
            a step slot, or add products in the <a href="/catalog">catalog</a>.
          </p>
        }

        <button type="submit" [disabled]="!canSave() || saving()">
          {{ saving() ? "Saving..." : "Save Routine" }}
        </button>
        @if (saveMessage()) {
          <p class="save-message" role="status">{{ saveMessage() }}</p>
        }
      </form>

      <section class="diagnostics" aria-labelledby="diagnostics-title">
        <h2 id="diagnostics-title">Routine diagnostics</h2>
        @if (warnings().length) {
          <ul class="warning-list">
            @for (warning of warnings(); track warning.id) {
              <li
                class="warning"
                [class.high]="warning.severity === 'high'"
                [class.caution]="warning.severity === 'caution'"
                [class.tip]="warning.severity === 'tip'"
                [attr.aria-label]="warning.severityLabel"
              >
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
                <div>
                  <p class="severity-label">{{ warning.severityLabel }}</p>
                  <h3>{{ warning.title }}</h3>
                  <p>{{ warning.explanation }}</p>
                  <a
                    [href]="warning.sourceUrl"
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    Source: {{ warning.sourceLabel }}
                  </a>
                </div>
              </li>
            }
          </ul>
        } @else {
          <p>No compatibility warnings for the currently assigned products.</p>
        }
      </section>

      @if (savedRoutines().length) {
        <section class="saved-routines" aria-labelledby="saved-title">
          <h2 id="saved-title">Saved routines</h2>
          <ul>
            @for (routine of savedRoutines(); track $index) {
              <li>
                {{ routine.name }} ·
                {{ routine.period === "am" ? "Morning" : "Evening" }}
              </li>
            }
          </ul>
        </section>
      }
    </section>
  `,
  styles: [
    `
      :host {
        display: block;
      }
      .routine-builder {
        display: grid;
        gap: 1.5rem;
        max-width: 64rem;
        margin: 0 auto;
      }
      .page-header,
      .routine-form,
      .diagnostics,
      .saved-routines {
        padding: 1.25rem;
        border: 1px solid #dfe5df;
        border-radius: 0.75rem;
        background: #fff;
      }
      .page-header h1,
      .page-header p,
      h2,
      h3,
      .section-hint {
        margin-top: 0;
      }
      .eyebrow {
        margin-bottom: 0.35rem;
        color: #53615c;
        font-size: 0.8rem;
        font-weight: 700;
        letter-spacing: 0.08em;
        text-transform: uppercase;
      }
      .routine-form {
        display: grid;
        gap: 1.25rem;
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
        border: 1px solid #dfe5df;
        border-radius: 0.5rem;
      }
      legend {
        padding: 0 0.35rem;
        font-weight: 700;
      }
      .section-hint {
        color: #53615c;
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
        color: #53615c;
        font-size: 0.85rem;
        font-weight: 400;
      }
      input,
      select,
      textarea {
        width: 100%;
        min-height: 2.75rem;
        padding: 0.55rem 0.65rem;
        border: 1px solid #87958f;
        border-radius: 0.35rem;
        background: #fff;
        color: #18221e;
        font: inherit;
      }
      input:focus-visible,
      select:focus-visible,
      textarea:focus-visible,
      summary:focus-visible,
      button:focus-visible,
      a:focus-visible {
        outline: 3px solid #1c6b53;
        outline-offset: 2px;
      }
      .custom-entry {
        display: grid;
        gap: 0.65rem;
        margin-top: 0.5rem;
      }
      .custom-entry summary {
        color: #1c6b53;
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
      button {
        justify-self: start;
        min-height: 2.75rem;
        padding: 0.65rem 1rem;
        border: 0;
        border-radius: 0.4rem;
        background: #1c6b53;
        color: #fff;
        font: inherit;
        font-weight: 700;
        cursor: pointer;
      }
      button:disabled {
        background: #78837e;
        cursor: not-allowed;
      }
      .empty-catalog {
        padding: 0.85rem;
        border-left: 4px solid #1c6b53;
        background: #f2f7f4;
      }
      .warning-list,
      .saved-routines ul {
        display: grid;
        gap: 0.75rem;
        margin: 0;
        padding: 0;
        list-style: none;
      }
      .warning {
        display: grid;
        grid-template-columns: 1.5rem 1fr;
        gap: 0.75rem;
        padding: 1rem;
        border: 1px solid #87958f;
        border-radius: 0.5rem;
      }
      .warning svg {
        width: 1.5rem;
        height: 1.5rem;
      }
      .warning h3,
      .warning p {
        margin-bottom: 0.4rem;
      }
      .warning a {
        overflow-wrap: anywhere;
      }
      .severity-label {
        font-weight: 700;
      }
      .high {
        border-color: #9c2929;
      }
      .caution {
        border-color: #8a5700;
      }
      .tip {
        border-color: #315a82;
      }
      @media (max-width: 38rem) {
        .page-header,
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
  private readonly inciParser = inject(InciParserService);
  private readonly routineStore = inject(RoutineStoreService);
  private readonly session = inject(SessionService);
  private customProductCounter = 0;

  readonly skincareSteps = SKINCARE_STEP_METADATA;
  readonly makeupSteps = MAKEUP_STEP_METADATA;
  readonly routineName = signal("");
  readonly period = signal<RoutinePeriod>("am");
  readonly slots = signal<RoutineSlot[]>(
    [...this.skincareSteps, ...this.makeupSteps].map(({ step }) => ({
      step,
      product: null,
    })),
  );
  readonly savedRoutines = this.routineStore.routines;
  readonly saveMessage = signal("");
  readonly saving = signal(false);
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
    name: this.routineName().trim(),
    period: this.period(),
    slots: this.slots(),
  }));
  readonly warnings = computed(() =>
    this.compatibilityEngine.evaluate(
      this.currentRoutine(),
      this.session.excludedAllergens(),
    ),
  );

  productsForStep(step: RoutineStep): Product[] {
    return this.catalog
      .products()
      .filter((product) => product.routineStep === step);
  }

  selectedProductId(step: RoutineStep): string {
    return this.slots().find((slot) => slot.step === step)?.product?.id ?? "";
  }

  setSlotProduct(step: RoutineStep, event: Event): void {
    const target = event.target;
    if (!(target instanceof HTMLSelectElement)) return;
    const product =
      this.catalog.products().find((item) => item.id === target.value) ?? null;
    this.slots.update((slots) =>
      slots.map((slot) => (slot.step === step ? { ...slot, product } : slot)),
    );
    this.saveMessage.set("");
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

    this.slots.update((slots) =>
      slots.map((slot) => (slot.step === step ? { ...slot, product } : slot)),
    );
    this.saveMessage.set("");
  }

  async saveRoutine(): Promise<void> {
    if (!this.canSave() || this.saving()) return;
    this.saveMessage.set("");
    this.saving.set(true);
    const saved = await this.routineStore.save(this.currentRoutine());
    this.saving.set(false);
    if (!saved) return;
    this.saveMessage.set(
      this.session.isAuthenticated()
        ? "Routine saved to your account."
        : "Routine saved for this browser session. Sign in to sync.",
    );
  }
}
