import { Component, effect, inject, input, signal } from "@angular/core";
import { FormsModule } from "@angular/forms";
import { RouterLink } from "@angular/router";
import { ShelfStoreService } from "../../../core/services/shelf-store.service";

@Component({
  selector: "glow-shelf-edit",
  standalone: true,
  imports: [FormsModule, RouterLink],
  template: `
    <section>
      @if (store.findItem(id()); as item) {
        <header>
          <h1>Edit notes</h1>
          <p>{{ item.product.name }} · {{ item.product.brand }}</p>
        </header>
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
            [disabled]="saving()"
            (click)="save()"
          >
            {{ saving() ? "Saving..." : "Save notes" }}
          </button>
          <a class="button secondary" [routerLink]="['/shelf', id()]">
            {{ hasUnsavedChanges() ? "Cancel" : "Back to product" }}
          </a>
        </div>
      } @else {
        <h1>Shelf item not found.</h1>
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
  private savedNotes = "";
  private loadedItemId: string | null = null;

  constructor() {
    // After a page refresh the shelf arrives later than this component, so fill
    // in the notes once per item, when it is first available.
    effect(() => {
      const item = this.store.findItem(this.id());
      if (!item || item.id === this.loadedItemId) return;
      this.loadedItemId = item.id;
      this.savedNotes = item.notes ?? "";
      this.notes.set(this.savedNotes);
    });
  }

  async save(): Promise<void> {
    const submitted = this.notes();
    this.saving.set(true);
    const saved = await this.store.updateNotes(this.id(), submitted);
    if (saved) this.savedNotes = submitted;
    this.saving.set(false);
  }

  hasUnsavedChanges(): boolean {
    return this.notes() !== this.savedNotes;
  }
}
