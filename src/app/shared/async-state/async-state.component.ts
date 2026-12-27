import { Component, EventEmitter, Input, Output } from "@angular/core";

/** Loading, error and empty messages. Listen to retry to offer a new try. */
@Component({
  selector: "glow-async-state",
  standalone: true,
  templateUrl: "./async-state.component.html",
})
export class AsyncStateComponent {
  @Input() loading = false;
  @Input() error = "";
  @Input() emptyMessage = "Nothing to show yet.";
  @Output() readonly retry = new EventEmitter<void>();
}
