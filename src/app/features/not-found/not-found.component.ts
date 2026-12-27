import { Component } from "@angular/core";
import { RouterLink } from "@angular/router";

@Component({
  selector: "glow-not-found",
  standalone: true,
  imports: [RouterLink],
  templateUrl: "./not-found.component.html",
  styles: [
    `
      section {
        max-width: 28rem;
        margin: clamp(1.5rem, 8vh, 5rem) auto;
        padding: 2rem 1.25rem;
        border: 1px solid var(--color-border);
        border-radius: var(--radius);
        background: var(--color-surface);
        text-align: center;
      }
      h1 {
        font-size: 2rem;
      }
      p {
        margin: 0.75rem 0 1.25rem;
        color: var(--color-muted);
      }
    `,
  ],
})
export class NotFoundComponent {}
