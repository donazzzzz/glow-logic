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
  templateUrl: "./shelf-edit.component.html",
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
