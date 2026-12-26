import { Component, computed, inject } from "@angular/core";
import { RouterLink } from "@angular/router";
import { CompatibilityEngineService } from "../../../core/services/compatibility-engine.service";
import { SessionService } from "../../../core/services/session.service";
import { formatDay, useByDay } from "../../../core/services/shelf-life";
import { ShelfStoreService } from "../../../core/services/shelf-store.service";
import { AsyncStateComponent } from "../../../shared/async-state/async-state.component";
import { WarningListComponent } from "../../../shared/warning-list/warning-list.component";

@Component({
  selector: "glow-shelf-list",
  standalone: true,
  imports: [RouterLink, AsyncStateComponent, WarningListComponent],
  template: `
    <section>
      <h1>My shelf</h1>
      @if (entries().length) {
        <p class="sensitivity-summary" role="status">
          @if (session.preferencesLoadFailed()) {
            The ingredients you avoid could not be loaded, so your shelf was not
            checked for them. <a routerLink="/profile">Try again</a> in your
            profile.
          } @else if (!session.excludedAllergens().length) {
            <a routerLink="/profile">Choose ingredients to avoid</a> in your
            profile to check your shelf for them.
          } @else if (matchCount()) {
            {{ matchCount() }} of {{ entries().length }} products on your shelf
            {{ matchCount() === 1 ? "contains" : "contain" }} ingredients you
            avoid.
          } @else {
            No listed ingredients match the ones you avoid.
          }
        </p>
        <ul class="shelf-items">
          @for (entry of entries(); track entry.item.id) {
            @let item = entry.item;
            <li>
              <div>
                <a class="name" [routerLink]="['/shelf', item.id]">{{
                  item.product.name
                }}</a>
                <p class="brand">{{ item.product.brand }}</p>
                @if (item.product.openedAt; as openedAt) {
                  <p class="dates">
                    <span>Opened {{ formatDay(openedAt) }}</span>
                    @if (useByDay(item.product); as useBy) {
                      &ngsp;<span>Use by {{ formatDay(useBy) }}</span>
                    }
                  </p>
                }
                @if (item.product.sourceNotes) {
                  <p class="source-data-note">
                    Source note: {{ item.product.sourceNotes }}
                  </p>
                }
              </div>
              <button
                type="button"
                class="button secondary"
                [attr.aria-label]="'Remove ' + item.product.name"
                (click)="store.removeItem(item.id)"
              >
                Remove
              </button>
              @if (entry.warnings.length) {
                <glow-warning-list [warnings]="entry.warnings" />
              }
            </li>
          }
        </ul>
      } @else {
        <glow-async-state
          [loading]="store.loadStatus() === 'loading'"
          [error]="
            store.loadStatus() === 'error'
              ? 'Your shelf could not be loaded. Check your connection.'
              : ''
          "
          emptyMessage="Your shelf is empty."
          (retry)="store.reload()"
        />
        @if (store.loadStatus() === "ready") {
          <a class="button" routerLink="/catalog">Browse the catalog</a>
        }
      }
    </section>
  `,
  styles: [
    `
      .sensitivity-summary {
        margin: 1rem 0 0;
        color: var(--color-muted);
      }
      .shelf-items {
        display: grid;
        gap: 0.75rem;
        margin: 1.25rem 0 0;
        padding: 0;
        list-style: none;
      }
      .shelf-items > li {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        justify-content: space-between;
        gap: 1rem;
        padding: 1rem;
        border: 1px solid var(--color-border);
        border-radius: var(--radius);
        background: var(--color-surface);
      }
      .shelf-items > li > div {
        flex: 1;
        min-width: 0;
      }
      .name {
        font-weight: 700;
        overflow-wrap: anywhere;
      }
      .brand,
      .dates {
        margin: 0.2rem 0 0;
        color: var(--color-muted);
        font-size: 0.9rem;
      }
      .dates span {
        display: inline-block;
        margin-right: 0.9rem;
      }
      glow-async-state {
        display: block;
        margin: 1rem 0;
      }
      glow-warning-list {
        flex: 0 0 100%;
      }
      .source-data-note {
        max-width: 52rem;
        margin: 0.35rem 0 0;
        color: var(--color-muted);
        font-size: 0.8rem;
        line-height: 1.4;
      }
    `,
  ],
})
export class ShelfListComponent {
  readonly store = inject(ShelfStoreService);
  readonly session = inject(SessionService);
  readonly formatDay = formatDay;
  readonly useByDay = useByDay;
  private readonly engine = inject(CompatibilityEngineService);

  readonly entries = computed(() =>
    this.store.items().map((item) => ({
      item,
      warnings: this.engine.evaluateProduct(
        item.product,
        this.session.excludedAllergens(),
      ),
    })),
  );
  readonly matchCount = computed(
    () =>
      this.entries().filter(({ warnings }) =>
        warnings.some(({ severity }) => severity === "high"),
      ).length,
  );
}
