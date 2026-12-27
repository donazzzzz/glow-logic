import { Component } from "@angular/core";
import { RouterLink } from "@angular/router";

@Component({
  selector: "glow-not-found",
  standalone: true,
  imports: [RouterLink],
  templateUrl: "./not-found.component.html",
  styles: [
    `
      p {
        margin: 0.75rem 0 1.25rem;
        color: var(--color-muted);
      }
    `,
  ],
})
export class NotFoundComponent {}
