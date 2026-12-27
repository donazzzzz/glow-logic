import { Component, EventEmitter, input, Output } from "@angular/core";
import { Routine } from "../../core/models/routine.model";

/** The list of saved routines. The page does the editing, printing and deleting. */
@Component({
  selector: "glow-saved-routines",
  standalone: true,
  templateUrl: "./saved-routines.component.html",
  styles: [
    `
      section {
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
      .section-hint {
        margin-top: 0;
        color: var(--color-muted);
        font-size: 0.9rem;
      }
      ul {
        display: grid;
        gap: 0.75rem;
        margin: 0;
        padding: 0;
        list-style: none;
      }
      li {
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
      @media (max-width: 38rem) {
        section {
          padding: 1rem;
        }
      }
    `,
  ],
})
export class SavedRoutinesComponent {
  readonly routines = input.required<readonly Routine[]>();
  /** Shown above the list, for example after a routine is deleted. */
  readonly message = input("");
  /** True while a routine is being saved, so it can't be edited or deleted. */
  readonly saving = input(false);
  @Output() readonly edit = new EventEmitter<Routine>();
  @Output() readonly print = new EventEmitter<Routine>();
  @Output() readonly remove = new EventEmitter<Routine>();
}
