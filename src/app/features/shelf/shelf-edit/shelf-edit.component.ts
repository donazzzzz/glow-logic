import { Component, Input } from '@angular/core';

@Component({
  selector: 'glow-shelf-edit',
  standalone: true,
  template: `<h1>Edit shelf item</h1><p>Item: {{ id }}</p><p>Editing is not connected yet.</p>`
})
export class ShelfEditComponent {
  @Input() id = '';

  hasUnsavedChanges(): boolean {
    return false;
  }
}