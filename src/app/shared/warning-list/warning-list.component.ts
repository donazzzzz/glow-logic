import { Component, input } from "@angular/core";
import { CompatibilityWarning } from "../../core/models/compatibility.model";

@Component({
  selector: "glow-warning-list",
  standalone: true,
  templateUrl: "./warning-list.component.html",
  styles: [
    `
      .warning-list {
        display: grid;
        gap: 0.75rem;
        margin: 0;
        padding: 0;
        list-style: none;
      }
      .warning {
        display: grid;
        grid-template-columns: 1.5rem minmax(0, 1fr);
        gap: 0.75rem;
        padding: 1rem;
        border: 1px solid var(--color-control-border);
        border-radius: var(--radius);
        background: var(--color-surface);
      }
      svg {
        width: 1.5rem;
        height: 1.5rem;
      }
      p {
        margin: 0 0 0.4rem;
        overflow-wrap: anywhere;
      }
      a {
        overflow-wrap: anywhere;
      }
      .severity-label {
        font-weight: 700;
      }
      .title {
        font-size: 1.1rem;
        font-weight: 700;
      }
      .high {
        border-color: var(--color-danger);
        background: #fbe3df;
      }
      .high svg,
      .high .severity-label {
        color: var(--color-danger);
      }
      .caution {
        border-color: #8a5700;
        background: #fdeecb;
      }
      .caution svg,
      .caution .severity-label {
        color: #7a4c00;
      }
      .tip {
        border-color: #315a82;
      }
    `,
  ],
})
export class WarningListComponent {
  readonly warnings = input.required<readonly CompatibilityWarning[]>();
}
