import { Component, input } from "@angular/core";
import { CompatibilityWarning } from "../../core/models/compatibility.model";

@Component({
  selector: "glow-warning-list",
  standalone: true,
  template: `
    <ul class="warning-list">
      @for (warning of warnings(); track warning.id) {
        <li
          class="warning"
          [class.high]="warning.severity === 'high'"
          [class.caution]="warning.severity === 'caution'"
          [class.tip]="warning.severity === 'tip'"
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
            <p class="title">{{ warning.title }}</p>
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
  `,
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
