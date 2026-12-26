import {
  Component,
  computed,
  effect,
  inject,
  input,
  signal,
} from "@angular/core";
import { FormsModule } from "@angular/forms";
import { RouterLink } from "@angular/router";
import { toDay } from "../../../core/services/shelf-life";
import { ShelfStoreService } from "../../../core/services/shelf-store.service";
import { AsyncStateComponent } from "../../../shared/async-state/async-state.component";

@Component({
  selector: "glow-shelf-edit",
  standalone: true,
  imports: [FormsModule, RouterLink, AsyncStateComponent],
  template: `
    <section>
      @if (store.findItem(id()); as item) {
        <header>
          <h1>Edit shelf item</h1>
          <p>{{ item.product.name }} · {{ item.product.brand }}</p>
        </header>
        <label for="shelf-opened">Opened on</label>
        <input
          id="shelf-opened"
          type="date"
          min="2000-01-01"
          [max]="today"
          aria-describedby="shelf-opened-hint"
          [attr.aria-invalid]="openedValid() ? null : true"
          [ngModel]="openedAt()"
          (ngModelChange)="openedAt.set($event)"
        />
        <p id="shelf-opened-hint" class="hint" role="status">
          @if (openedValid()) {
            The use-by date is counted from this day.
          } @else {
            Enter a date from 2000 up to today.
          }
        </p>
        <label for="shelf-notes">Notes</label>
        <textarea
          id="shelf-notes"
          [ngModel]="notes()"
          (ngModelChange)="notes.set($event)"
        ></textarea>
        <div class="actions">
          <button
            type="button"
            class="button"
            [disabled]="saving() || !openedValid()"
            (click)="save()"
          >
            {{ saving() ? "Saving..." : "Save changes" }}
          </button>
          <a class="button secondary" [routerLink]="['/shelf', id()]">
            {{ hasUnsavedChanges() ? "Cancel" : "Back to product" }}
          </a>
        </div>
      } @else {
        <glow-async-state
          [loading]="store.loadStatus() === 'loading'"
          [error]="
            store.loadStatus() === 'error'
              ? 'Your shelf could not be loaded. Check your connection.'
              : ''
          "
          emptyMessage="Shelf item not found."
          (retry)="store.reload()"
        />
        <a class="text-link" routerLink="/shelf">Back to my shelf</a>
      }
    </section>
  `,
  styles: [
    `
      section {
        display: grid;
        gap: 0.75rem;
        max-width: 48rem;
      }
      header {
        margin-bottom: 0.5rem;
      }
      header p {
        margin: 0.5rem 0 0;
        color: var(--color-muted);
        overflow-wrap: anywhere;
      }
      label {
        font-weight: 700;
      }
      #shelf-opened {
        max-width: 14rem;
      }
      .hint {
        margin: 0 0 0.5rem;
        color: var(--color-muted);
        font-size: 0.9rem;
      }
      .actions {
        display: flex;
        flex-wrap: wrap;
        gap: 0.65rem;
      }
    `,
  ],
})
export class ShelfEditComponent {
  readonly id = input("");
  readonly store = inject(ShelfStoreService);
  readonly saving = signal(false);
  readonly notes = signal("");
  readonly openedAt = signal("");
  readonly today = toDay();
  readonly openedValid = computed(
    () => this.openedAt() >= "2000-01-01" && this.openedAt() <= this.today,
  );
  private savedNotes = "";
  private savedOpenedAt = "";
  private loadedItemId: string | null = null;

  constructor() {
    // After a page refresh the shelf arrives later than this component, so fill
    // in the form once per item, when it is first available.
    effect(() => {
      const item = this.store.findItem(this.id());
      if (!item || item.id === this.loadedItemId) return;
      this.loadedItemId = item.id;
      this.savedNotes = item.notes ?? "";
      this.notes.set(this.savedNotes);
      this.savedOpenedAt = item.product.openedAt ?? "";
      this.openedAt.set(this.savedOpenedAt);
    });
  }

  async save(): Promise<void> {
    if (!this.openedValid() || this.saving()) return;
    const notes = this.notes();
    const openedAt = this.openedAt();
    this.saving.set(true);
    const saved = await this.store.updateItem(this.id(), { notes, openedAt });
    if (saved) {
      this.savedNotes = notes;
      this.savedOpenedAt = openedAt;
    }
    this.saving.set(false);
  }

  hasUnsavedChanges(): boolean {
    return (
      this.notes() !== this.savedNotes || this.openedAt() !== this.savedOpenedAt
    );
  }
}
