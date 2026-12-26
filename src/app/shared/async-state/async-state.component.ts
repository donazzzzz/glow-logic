import { Component, EventEmitter, Input, Output } from "@angular/core";

/** Loading, error and empty messages. Listen to retry to offer a new try. */
@Component({
  selector: "glow-async-state",
  standalone: true,
  template: `
    <p role="status" aria-live="polite">
      {{ loading ? "Loading…" : error ? error : emptyMessage }}
    </p>
    @if (error && !loading && retry.observed) {
      <button type="button" class="button" (click)="retry.emit()">
        Try again
      </button>
    }
  `,
})
export class AsyncStateComponent {
  @Input() loading = false;
  @Input() error = "";
  @Input() emptyMessage = "Nothing to show yet.";
  @Output() readonly retry = new EventEmitter<void>();
}
