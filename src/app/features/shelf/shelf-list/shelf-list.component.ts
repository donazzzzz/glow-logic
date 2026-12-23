import { Component, inject } from "@angular/core";
import { RouterLink } from "@angular/router";
import { ShelfStoreService } from "../../../core/services/shelf-store.service";
import { AsyncStateComponent } from "../../../shared/async-state/async-state.component";

@Component({
  selector: "glow-shelf-list",
  standalone: true,
  imports: [RouterLink, AsyncStateComponent],
  template: `
    <section>
      <h1>My shelf</h1>
      @if (store.items().length) {
        <ul>
          @for (item of store.items(); track item.id) {
            <li>
              <div>
                <a [routerLink]="['/shelf', item.id]">{{
                  item.product.name
                }}</a>
                @if (item.product.sourceNotes) {
                  <p class="source-data-note">
                    Source note: {{ item.product.sourceNotes }}
                  </p>
                  @if (item.product.needsPackVerification) {
                    <p class="pack-review-note">Pack verification required</p>
                  }
                }
              </div>
              <button type="button" (click)="store.removeItem(item.id)">
                Remove
              </button>
            </li>
          }
        </ul>
      } @else {
        <glow-async-state emptyMessage="Your shelf is empty." />
      }
    </section>
  `,
  styles: [
    `
      li {
        display: flex;
        align-items: flex-start;
        justify-content: space-between;
        gap: 1rem;
        padding: 0.85rem 0;
        border-bottom: 1px solid #dfe5df;
      }
      .pack-review-note {
        display: inline-block;
        margin: 0.35rem 0 0;
        padding: 0.25rem 0.45rem;
        background: #f8ece5;
        color: #8a4d32;
        font-size: 0.72rem;
        font-weight: 700;
      }
      .source-data-note {
        max-width: 52rem;
        margin: 0.35rem 0 0;
        color: #53615c;
        font-size: 0.78rem;
        line-height: 1.35;
      }
    `,
  ],
})
export class ShelfListComponent {
  readonly store = inject(ShelfStoreService);
}
