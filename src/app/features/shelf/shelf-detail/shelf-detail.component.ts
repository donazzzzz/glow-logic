import { Component, Input, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ShelfStoreService } from '../../../core/services/shelf-store.service';
import { AsyncStateComponent } from '../../../shared/async-state/async-state.component';

@Component({
  selector: 'glow-shelf-detail',
  standalone: true,
  imports: [RouterLink, AsyncStateComponent],
  template: `
    @if (store.findItem(id); as item) {
      <h1>{{ item.product.name }}</h1>
      <p>{{ item.product.brand }} · {{ item.product.category }}</p>
      <p>{{ item.notes || 'No notes yet.' }}</p>
      <a [routerLink]="['/shelf', id, 'edit']">Edit item</a>
      <button type="button" (click)="removeItem(item)">Remove from shelf</button>
    } @else {
      <glow-async-state emptyMessage="Shelf item not found." />
    }
  `
})
export class ShelfDetailComponent {
  @Input() id = '';
  readonly store = inject(ShelfStoreService);

  removeItem(item: { id: string }): void {
    this.store.removeItem(item.id);
  }
}