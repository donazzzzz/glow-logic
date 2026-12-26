import { Component, EventEmitter, Input, Output } from "@angular/core";

@Component({
  selector: "glow-save-error",
  standalone: true,
  template: `
    <div role="alert">
      @if (message) {
        <div class="save-error">
          <p><strong>Not saved.</strong> {{ message }}</p>
          <button type="button" (click)="dismissed.emit()">Dismiss</button>
        </div>
      }
    </div>
  `,
  styles: [
    `
      .save-error {
        position: fixed;
        right: 1rem;
        bottom: 1rem;
        left: 1rem;
        z-index: 50;
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 1rem;
        max-width: 34rem;
        margin: 0 auto;
        padding: 0.9rem 1rem;
        border: 1px solid #9c2929;
        border-left-width: 4px;
        background: var(--color-surface);
        color: var(--color-ink);
        box-shadow: 0 0.5rem 2rem rgb(17 34 27 / 22%);
      }
      p {
        margin: 0;
      }
      button {
        flex-shrink: 0;
        min-height: 2.75rem;
        padding: 0.5rem 0.9rem;
        border: 1px solid var(--color-border-strong);
        background: transparent;
        color: var(--color-ink);
        font-weight: 700;
      }
    `,
  ],
})
export class SaveErrorComponent {
  @Input({ required: true }) message = "";
  @Output() readonly dismissed = new EventEmitter<void>();
}
