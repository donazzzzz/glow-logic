import { Component, effect, inject, input, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { ShelfStoreService } from '../../../core/services/shelf-store.service';

@Component({
  selector: 'glow-shelf-edit',
  standalone: true,
  imports: [FormsModule, RouterLink],
  template: `
    @if (store.findItem(id()); as item) {
      <h1>Edit {{ item.product.name }}</h1>
      <label for="shelf-notes">Notes</label>
      <textarea id="shelf-notes" [ngModel]="notes()" (ngModelChange)="notes.set($event)"></textarea>
      <button type="button" [disabled]="saving()" (click)="save()">
        {{ saving() ? 'Saving...' : 'Save notes' }}
      </button>
      <a [routerLink]="['/shelf', id()]">Cancel</a>
    } @else {
      <h1>Shelf item not found.</h1>
    }
  `
})
export class ShelfEditComponent {
  readonly id = input('');
  readonly store = inject(ShelfStoreService);
  readonly saving = signal(false);
  readonly notes = signal('');
  private savedNotes = '';
  private loadedItemId: string | null = null;

  constructor() {
    // After a page refresh the shelf arrives later than this component, so fill
    // in the notes once per item, when it is first available.
    effect(() => {
      const item = this.store.findItem(this.id());
      if (!item || item.id === this.loadedItemId) return;
      this.loadedItemId = item.id;
      this.savedNotes = item.notes ?? '';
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