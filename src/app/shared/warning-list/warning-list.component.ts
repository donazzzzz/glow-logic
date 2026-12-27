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
        background: var(--color-danger-soft);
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
      @media screen {
        :host-context([data-theme="dark"]) .caution {
          border-color: #d9a441;
          background: #3b2e10;
        }
        :host-context([data-theme="dark"]) .caution svg,
        :host-context([data-theme="dark"]) .caution .severity-label {
          color: #ffd98a;
        }
        :host-context([data-theme="dark"]) .tip {
          border-color: #7fb0dd;
        }
      }
    `,
  ],
})
export class WarningListComponent {
  readonly warnings = input.required<readonly CompatibilityWarning[]>();
}
