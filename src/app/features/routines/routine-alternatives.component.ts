import {
  Component,
  ElementRef,
  EventEmitter,
  inject,
  input,
  Output,
} from "@angular/core";
import { BASE_LABELS, Product } from "../../core/models/product.model";
import {
  ROUTINE_STEP_METADATA,
  RoutineStep,
} from "../../core/models/routine.model";
import { RoutineAlternative } from "../../core/services/alternative-finder.service";

/** The product the user picked, and the step it goes in. */
export interface AlternativeChoice {
  step: RoutineStep;
  product: Product;
}

@Component({
  selector: "glow-routine-alternatives",
  standalone: true,
  templateUrl: "./routine-alternatives.component.html",
  styles: [
    `
      :host {
        display: block;
        margin-top: 1.25rem;
      }
      h3,
      p {
        margin: 0 0 0.4rem;
        overflow-wrap: anywhere;
      }
      .hint,
      small {
        color: var(--color-muted);
        font-size: 0.9rem;
      }
      ul {
        display: grid;
        margin: 0;
        padding: 0;
        list-style: none;
      }
      .steps {
        gap: 1rem;
        margin-top: 0.9rem;
      }
      .options {
        border: 1px solid var(--color-border);
        border-radius: var(--radius);
      }
      .options li {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 0.75rem;
        padding: 0.6rem 0.75rem;
      }
      .options li + li {
        border-top: 1px solid var(--color-border);
      }
      .options span {
        min-width: 0;
        overflow-wrap: anywhere;
      }
      small {
        display: block;
      }
      button {
        flex-shrink: 0;
      }
    `,
  ],
})
export class RoutineAlternativesComponent {
  readonly alternatives = input.required<readonly RoutineAlternative[]>();
  @Output() readonly choose = new EventEmitter<AlternativeChoice>();
  readonly baseLabels = BASE_LABELS;
  readonly element: HTMLElement = inject(ElementRef).nativeElement;

  stepLabel(step: RoutineStep): string {
    return (
      ROUTINE_STEP_METADATA.find((item) => item.step === step)?.label ?? step
    );
  }
}
