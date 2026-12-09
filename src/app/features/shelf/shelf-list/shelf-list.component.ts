import { Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ShelfStoreService } from '../../../core/services/shelf-store.service';
import { AsyncStateComponent } from '../../../shared/async-state/async-state.component';

@Component({
  selector: 'glow-shelf-list',
  standalone: true,
  imports: [RouterLink, AsyncStateComponent],
  template: `
    <section>
      <h1>My shelf</h1>
      @if (store.items().length) {
        <ul>
          @for (item of store.items(); track item.id) {
            <li>
              <a [routerLink]="['/shelf', item.id]">{{ item.product.name }}</a>
              <button type="button" (click)="store.removeItem(item.id)">Remove</button>
            </li>
          }
        </ul>
      } @else {
        <glow-async-state emptyMessage="Your shelf is empty." />
      }
    </section>
  `
})
export class ShelfListComponent {
  readonly store = inject(ShelfStoreService);
}