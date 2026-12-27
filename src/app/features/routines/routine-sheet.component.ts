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
  templateUrl: "./routine-sheet.component.html",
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
        font-size: 1.6rem;
        overflow-wrap: anywhere;
      }
      h1 + p {
        margin: 0.25rem 0 0;
      }
      /* Two columns when the paper is wide enough, so a full routine also fits
         on one landscape page. Not with an orientation query, because Safari on
         iPhone answers that for the screen and not for the paper. */
      .groups {
        display: grid;
        grid-template-columns: repeat(auto-fit, minmax(min(24rem, 100%), 1fr));
        column-gap: 2rem;
      }
      h2 {
        margin: 0.75rem 0 0.15rem;
        font-size: 1.05rem;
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
        gap: 0.75rem;
        padding: 0.2rem 0;
        border-bottom: 1px solid #bbb;
        font-size: 0.85rem;
        line-height: 1.25;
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
        font-size: 0.75rem;
      }
      .note {
        margin: 0.5rem 0 0;
        font-size: 0.75rem;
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
