import { Component, Input, inject } from "@angular/core";
import { Router, RouterLink } from "@angular/router";
import { Product } from "../../../core/models/product.model";
import { CompatibilityEngineService } from "../../../core/services/compatibility-engine.service";
import { SessionService } from "../../../core/services/session.service";
import { formatDay, useByDay } from "../../../core/services/shelf-life";
import { ShelfStoreService } from "../../../core/services/shelf-store.service";
import { AsyncStateComponent } from "../../../shared/async-state/async-state.component";
import { WarningListComponent } from "../../../shared/warning-list/warning-list.component";

@Component({
  selector: "glow-shelf-detail",
  standalone: true,
  imports: [RouterLink, AsyncStateComponent, WarningListComponent],
  templateUrl: "./shelf-detail.component.html",
  styles: [
    `
      section {
        display: grid;
        gap: 1.25rem;
        max-width: 48rem;
      }
      .text-link {
        justify-self: start;
      }
      h1 {
        overflow-wrap: anywhere;
      }
      p {
        margin: 0;
      }
      header p {
        margin-top: 0.5rem;
        color: var(--color-muted);
      }
      .notes {
        padding: 1rem;
        border: 1px solid var(--color-border);
        border-radius: var(--radius);
        background: var(--color-surface);
      }
      .shelf-life {
        border-color: transparent;
        background: var(--color-accent-soft);
      }
      .notes h2 {
        margin-bottom: 0.4rem;
        font-size: 1rem;
      }
      .note-text {
        overflow-wrap: anywhere;
        white-space: pre-wrap;
      }
      .actions {
        display: flex;
        flex-wrap: wrap;
        gap: 0.65rem;
      }
      .source-data-note {
        padding: 0.75rem;
        border-left: 3px solid var(--color-accent);
        border-radius: var(--radius);
        background: var(--color-accent-soft);
        font-size: 0.85rem;
        line-height: 1.45;
      }
    `,
  ],
})
export class ShelfDetailComponent {
  @Input() id = "";
  readonly store = inject(ShelfStoreService);
  readonly formatDay = formatDay;
  readonly useByDay = useByDay;
  private readonly router = inject(Router);
  private readonly session = inject(SessionService);
  private readonly engine = inject(CompatibilityEngineService);

  warningsFor(product: Product) {
    return this.engine.evaluateProduct(
      product,
      this.session.excludedAllergens(),
    );
  }

  removeItem(item: { id: string }): void {
    void this.store.removeItem(item.id);
    void this.router.navigateByUrl("/shelf");
  }
}
