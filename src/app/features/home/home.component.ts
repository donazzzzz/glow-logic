import { Component, computed, inject } from "@angular/core";
import { RouterLink } from "@angular/router";
import { CatalogStoreService } from "../../core/services/catalog-store.service";
import { RoutineStoreService } from "../../core/services/routine-store.service";
import { ShelfStoreService } from "../../core/services/shelf-store.service";

@Component({
  selector: "glow-home",
  standalone: true,
  imports: [RouterLink],
  template: `
    <section class="home-page">
      <header class="welcome-row">
        <div>
          <p class="eyebrow">YOUR BEAUTY DESK</p>
          <h1>Beauty, in <em>balance.</em></h1>
        </div>
        <a class="text-link" routerLink="/routines">Build a routine</a>
      </header>

      <section class="feature-band" aria-labelledby="feature-title">
        <div class="feature-copy">
          <p class="eyebrow">A MOMENT FOR YOU</p>
          <h2 id="feature-title">
            A little more intention. <span>A lot more you.</span>
          </h2>
          <div class="feature-actions">
            <a class="primary-action" routerLink="/routines">Start a routine</a>
            <a class="light-link" routerLink="/catalog">Browse products</a>
          </div>
        </div>
        <figure class="feature-photo">
          <img
            src="/images/homepage-makeup.webp"
            alt="Makeup swatches in neutral, rose, and white shades on a pale surface"
            fetchpriority="high"
          />
        </figure>
      </section>

      <section class="stats" aria-label="Your collection at a glance">
        <article class="stat stat-catalog">
          <span>Catalog</span>
          <strong>{{ productCount() }}</strong>
          <small>products</small>
        </article>
        <article class="stat stat-shelf">
          <span>My shelf</span>
          <strong>{{ shelfCount() }}</strong>
          <small>saved products</small>
        </article>
        <article class="stat stat-routines">
          <span>Routines</span>
          <strong>{{ routineCount() }}</strong>
          <small>saved routines</small>
        </article>
        <article class="stat stat-inci">
          <span>Ingredient lists</span>
          <strong>{{ ingredientCount() }}</strong>
          <small>of {{ productCount() }} products</small>
        </article>
      </section>

      <div class="workspace-grid">
        <section class="workspace-section" aria-labelledby="shelf-title">
          <header class="section-heading">
            <div>
              <p class="eyebrow">COLLECTION</p>
              <h2 id="shelf-title">On your shelf</h2>
            </div>
            <a class="text-link" routerLink="/shelf">View shelf</a>
          </header>
          @if (recentShelf().length) {
            <ul class="collection-list">
              @for (item of recentShelf(); track item.id) {
                <li>
                  <a [routerLink]="['/shelf', item.id]">
                    <span class="list-title">{{ item.product.name }}</span>
                    <span class="list-detail">{{ item.product.brand }}</span>
                  </a>
                </li>
              }
            </ul>
          } @else if (shelf.loadStatus() === "loading") {
            <div class="empty-state"><p>Loading…</p></div>
          } @else if (shelf.loadStatus() === "error") {
            <div class="empty-state">
              <p role="status">Your shelf could not be loaded.</p>
              <button
                type="button"
                class="button secondary"
                (click)="shelf.reload()"
              >
                Try again
              </button>
            </div>
          } @else {
            <div class="empty-state">
              <p>Your shelf is ready when you are.</p>
              <a routerLink="/catalog">Find a product</a>
            </div>
          }
        </section>

        <section
          class="workspace-section routine-section"
          aria-labelledby="routines-title"
        >
          <header class="section-heading">
            <div>
              <p class="eyebrow">YOUR RHYTHM</p>
              <h2 id="routines-title">Recent routines</h2>
            </div>
            <a class="text-link" routerLink="/routines">Open routines</a>
          </header>
          @if (recentRoutines().length) {
            <ul class="collection-list">
              @for (routine of recentRoutines(); track $index) {
                <li>
                  <div>
                    <span class="list-title">{{ routine.name }}</span>
                    <span class="list-detail">
                      {{ routine.period === "am" ? "Morning" : "Evening" }} ·
                      {{ routine.slots.filter((slot) => slot.product).length }}
                      products
                    </span>
                  </div>
                </li>
              }
            </ul>
          } @else if (routineStore.loadStatus() === "loading") {
            <div class="empty-state"><p>Loading…</p></div>
          } @else if (routineStore.loadStatus() === "error") {
            <div class="empty-state">
              <p role="status">Your routines could not be loaded.</p>
              <button
                type="button"
                class="button secondary"
                (click)="routineStore.reload()"
              >
                Try again
              </button>
            </div>
          } @else {
            <div class="empty-state">
              <p>No routines saved yet.</p>
              <a routerLink="/routines">Create your first routine</a>
            </div>
          }
        </section>
      </div>

      <section class="coverage-band" aria-labelledby="coverage-title">
        <div>
          <p class="eyebrow">DATA COVERAGE</p>
          <h2 id="coverage-title">Ingredient lists, clearly counted.</h2>
          <p>
            {{
              productCount() && ingredientCount() === productCount()
                ? "Every product has an ingredient list."
                : "Products without an ingredient list cannot be checked."
            }}
            If a formula's base is unclear, it is shown as unknown.
          </p>
        </div>
        <div class="coverage-meter">
          <div class="coverage-label">
            <strong>{{ coveragePercent() }}%</strong>
            <span
              >{{ ingredientCount() }} of {{ productCount() }} products</span
            >
          </div>
          <div
            class="coverage-track"
            role="progressbar"
            aria-label="Catalog ingredient list coverage"
            [attr.aria-valuenow]="coveragePercent()"
            aria-valuemin="0"
            aria-valuemax="100"
          >
            <span [style.width.%]="coveragePercent()"></span>
          </div>
          <a routerLink="/catalog">Explore the catalog</a>
        </div>
      </section>
    </section>
  `,
  styleUrls: ["./home-hero.css", "./home-dashboard.css"],
})
export class HomeComponent {
  readonly catalog = inject(CatalogStoreService);
  readonly shelf = inject(ShelfStoreService);
  readonly routineStore = inject(RoutineStoreService);

  readonly productCount = computed(() => this.catalog.products().length);
  readonly shelfCount = computed(() =>
    this.shelf.loadStatus() === "ready" ? this.shelf.items().length : "–",
  );
  readonly routineCount = computed(() =>
    this.routineStore.loadStatus() === "ready"
      ? this.routineStore.routines().length
      : "–",
  );
  readonly ingredientCount = computed(
    () =>
      this.catalog
        .products()
        .filter((product) => product.ingredientsRaw?.trim()).length,
  );
  readonly coveragePercent = computed(() =>
    this.productCount()
      ? Math.round((this.ingredientCount() / this.productCount()) * 100)
      : 0,
  );
  readonly recentShelf = computed(() => this.shelf.items().slice(-3).reverse());
  readonly recentRoutines = computed(() =>
    this.routineStore.routines().slice(-3).reverse(),
  );
}
