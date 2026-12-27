import { Component, computed, inject } from "@angular/core";
import { RouterLink } from "@angular/router";
import { CompatibilityEngineService } from "../../../core/services/compatibility-engine.service";
import { SessionService } from "../../../core/services/session.service";
import {
  formatDay,
  USE_BY_LABELS,
  useByDay,
  useByStatus,
} from "../../../core/services/shelf-life";
import { ShelfStoreService } from "../../../core/services/shelf-store.service";
import { AsyncStateComponent } from "../../../shared/async-state/async-state.component";
import { WarningListComponent } from "../../../shared/warning-list/warning-list.component";

@Component({
  selector: "glow-shelf-list",
  standalone: true,
  imports: [RouterLink, AsyncStateComponent, WarningListComponent],
  templateUrl: "./shelf-list.component.html",
  styles: [
    `
      header p {
        margin: 0.75rem 0 0;
        color: var(--color-muted);
      }
      .sensitivity-summary {
        margin: 1.5rem 0 0;
      }
      .empty {
        max-width: 28rem;
        margin: 2rem auto;
        padding: 2rem 1.25rem;
        border: 1px solid var(--color-border);
        border-radius: var(--radius);
        background: var(--color-surface);
        text-align: center;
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
      .dates {
        display: flex;
        flex-wrap: wrap;
        gap: 0.4rem;
        margin-top: 0.55rem;
      }
      .dates span {
        padding: 0.2rem 0.65rem;
        border-radius: 1rem;
        background: #eceeec;
        color: #55625b;
        font-size: 0.8rem;
        font-weight: 600;
      }
      /* The same colors as "Use these first" on Home. */
      .dates .ok {
        background: #bddcbf;
        color: var(--color-brand-dark);
      }
      .dates .soon {
        background: #ffe08a;
        color: #5c3a00;
      }
      .dates .past {
        background: var(--color-danger);
        color: #fff;
      }
      .shelf-items .button {
        margin-right: -0.5rem;
        padding-inline: 0.5rem;
        border-color: transparent;
        color: var(--color-muted);
        font-weight: 500;
        text-decoration: underline;
        text-underline-offset: 0.2em;
      }
      .shelf-items .button:hover {
        background: var(--color-peach);
        color: var(--color-danger);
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
  readonly useByStatus = useByStatus;
  readonly useByLabels = USE_BY_LABELS;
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
