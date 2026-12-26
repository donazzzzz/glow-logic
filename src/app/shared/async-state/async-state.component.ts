import { Component, Input } from "@angular/core";

@Component({
  selector: "glow-async-state",
  standalone: true,
  template: `
    <p role="status" aria-live="polite">
      {{ loading ? "Loading…" : error ? error : emptyMessage }}
    </p>
  `,
})
export class AsyncStateComponent {
  @Input() loading = false;
  @Input() error = "";
  @Input() emptyMessage = "Nothing to show yet.";
}
