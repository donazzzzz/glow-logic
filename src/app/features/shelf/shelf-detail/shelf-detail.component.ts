import { Component, Input, inject } from "@angular/core";
import { RouterLink } from "@angular/router";
import { ShelfStoreService } from "../../../core/services/shelf-store.service";
import { AsyncStateComponent } from "../../../shared/async-state/async-state.component";

@Component({
  selector: "glow-shelf-detail",
  standalone: true,
  imports: [RouterLink, AsyncStateComponent],
  template: `
    @if (store.findItem(id); as item) {
      <h1>{{ item.product.name }}</h1>
      <p>{{ item.product.brand }} · {{ item.product.category }}</p>
      @if (item.product.sourceNotes) {
        <p class="source-data-note">
          Source note: {{ item.product.sourceNotes }}
        </p>
        @if (item.product.needsPackVerification) {
          <p class="pack-review-note">Pack verification required</p>
        }
      }
      <p>{{ item.notes || "No notes yet." }}</p>
      <a [routerLink]="['/shelf', id, 'edit']">Edit item</a>
      <button type="button" (click)="removeItem(item)">
        Remove from shelf
      </button>
    } @else {
      <glow-async-state emptyMessage="Shelf item not found." />
    }
  `,
  styles: [
    `
      .pack-review-note {
        display: inline-block;
        margin: 0.5rem 0;
        padding: 0.25rem 0.45rem;
        background: #f8ece5;
        color: #8a4d32;
        font-size: 0.72rem;
        font-weight: 700;
      }
      .source-data-note {
        max-width: 52rem;
        margin: 0.75rem 0;
        padding: 0.75rem;
        border-left: 3px solid #c28a68;
        background: #f8ece5;
        color: #53615c;
        font-size: 0.82rem;
        line-height: 1.45;
      }
    `,
  ],
})
export class ShelfDetailComponent {
  @Input() id = "";
  readonly store = inject(ShelfStoreService);

  removeItem(item: { id: string }): void {
    this.store.removeItem(item.id);
  }
}
