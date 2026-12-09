import { Component, inject, Input, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { ShelfStoreService } from '../../../core/services/shelf-store.service';

@Component({
  selector: 'glow-shelf-edit',
  standalone: true,
  imports: [FormsModule, RouterLink],
  template: `
    @if (store.findItem(id); as item) {
      <h1>Edit {{ item.product.name }}</h1>
      <label for="shelf-notes">Notes</label>
      <textarea id="shelf-notes" [(ngModel)]="notes"></textarea>
      <button type="button" (click)="save()">Save notes</button>
      <a [routerLink]="['/shelf', id]">Cancel</a>
    } @else {
      <h1>Shelf item not found.</h1>
    }
  `
})
export class ShelfEditComponent implements OnInit {
  @Input() id = '';
  readonly store = inject(ShelfStoreService);
  notes = '';
  private savedNotes = '';

  ngOnInit(): void {
    const item = this.store.findItem(this.id);
    this.notes = item?.notes ?? '';
    this.savedNotes = this.notes;
  }

  save(): void {
    this.store.updateNotes(this.id, this.notes);
    this.savedNotes = this.notes;
  }

  hasUnsavedChanges(): boolean {
    return this.notes !== this.savedNotes;
  }
}