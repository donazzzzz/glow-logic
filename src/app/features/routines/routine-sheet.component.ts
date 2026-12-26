import { Component, computed, input } from "@angular/core";
import {
  MAKEUP_STEP_METADATA,
  Routine,
  SKINCARE_STEP_METADATA,
} from "../../core/models/routine.model";

/** A saved routine as a paper checklist. Only visible when printing. */
@Component({
  selector: "glow-routine-sheet",
  standalone: true,
  template: `
    <h1>{{ routine().name }}</h1>
    <p>{{ routine().period === "am" ? "Morning" : "Evening" }} routine</p>
    @for (group of groups(); track group.title) {
      <h2>{{ group.title }}</h2>
      <ul>
        @for (step of group.steps; track step.label) {
          <li>
            <span class="box" aria-hidden="true"></span>
            <span>
              <strong>{{ step.label }}</strong>
              {{ step.product }}
            </span>
          </li>
        }
      </ul>
    }
    <p class="note">Made with GlowLogic. Not medical advice.</p>
  `,
  styles: [
    `
      :host {
        display: none;
      }
      @media print {
        :host {
          display: block;
          color: #000;
        }
      }
      h1 {
        font-size: 2rem;
        overflow-wrap: anywhere;
      }
      h1 + p {
        margin: 0.4rem 0 0;
      }
      h2 {
        margin: 1rem 0 0.25rem;
        font-size: 1.15rem;
        break-after: avoid;
      }
      ul {
        margin: 0;
        padding: 0;
        list-style: none;
      }
      li {
        display: flex;
        align-items: center;
        gap: 0.9rem;
        padding: 0.35rem 0;
        border-bottom: 1px solid #bbb;
        break-inside: avoid;
        overflow-wrap: anywhere;
      }
      .box {
        flex-shrink: 0;
        width: 1.2rem;
        height: 1.2rem;
        border: 2px solid #000;
        border-radius: 0.2rem;
      }
      strong {
        display: block;
        font-size: 0.85rem;
      }
      .note {
        margin: 0.75rem 0 0;
        font-size: 0.8rem;
      }
    `,
  ],
})
export class RoutineSheetComponent {
  readonly routine = input.required<Routine>();

  /** Filled steps only, in the order they are applied. */
  readonly groups = computed(() =>
    [
      { title: "Skincare", steps: SKINCARE_STEP_METADATA },
      { title: "Makeup", steps: MAKEUP_STEP_METADATA },
    ]
      .map(({ title, steps }) => ({
        title,
        steps: steps.flatMap(({ step, label }) => {
          const product = this.routine().slots.find(
            (slot) => slot.step === step,
          )?.product;
          if (!product) return [];
          const isCustom = product.dataSource === "User-entered (unverified)";
          return [
            {
              label,
              product: isCustom
                ? product.name
                : `${product.brand} ${product.name}`,
            },
          ];
        }),
      }))
      .filter(({ steps }) => steps.length),
  );
}
