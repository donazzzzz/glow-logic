import { Component, Input, inject } from "@angular/core";
import { Router, RouterLink } from "@angular/router";
import { Product } from "../../../core/models/product.model";
import { CompatibilityEngineService } from "../../../core/services/compatibility-engine.service";
import { SessionService } from "../../../core/services/session.service";
import { ShelfStoreService } from "../../../core/services/shelf-store.service";
import { AsyncStateComponent } from "../../../shared/async-state/async-state.component";
import { WarningListComponent } from "../../../shared/warning-list/warning-list.component";

@Component({
  selector: "glow-shelf-detail",
  standalone: true,
  imports: [RouterLink, AsyncStateComponent, WarningListComponent],
  template: `
    <section>
      <a class="text-link" routerLink="/shelf">Back to my shelf</a>
      @if (store.findItem(id); as item) {
        <header>
          <h1>{{ item.product.name }}</h1>
          <p>{{ item.product.brand }} · {{ item.product.category }}</p>
        </header>
        @if (item.product.sourceNotes) {
          <p class="source-data-note">
            Source note: {{ item.product.sourceNotes }}
          </p>
        }
        @let warnings = warningsFor(item.product);
        @if (warnings.length) {
          <glow-warning-list [warnings]="warnings" />
        }
        <div class="notes">
          <h2>Notes</h2>
          <p>{{ item.notes || "No notes yet." }}</p>
        </div>
        <div class="actions">
          <a class="button" [routerLink]="['/shelf', id, 'edit']">Edit notes</a>
          <button
            type="button"
            class="button danger"
            (click)="removeItem(item)"
          >
            Remove from shelf
          </button>
        </div>
      } @else {
        <glow-async-state emptyMessage="Shelf item not found." />
      }
    </section>
  `,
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
      .notes h2 {
        margin-bottom: 0.4rem;
        font-size: 1rem;
      }
      .notes p {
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
