import { Component } from "@angular/core";
import { RouterLink } from "@angular/router";

@Component({
  selector: "glow-not-found",
  standalone: true,
  imports: [RouterLink],
  template: `
    <h1>Page not found</h1>
    <p>This page does not exist or has moved.</p>
    <a class="button" routerLink="/catalog">Return to the catalog</a>
  `,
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
