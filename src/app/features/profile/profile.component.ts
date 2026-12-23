import { Component, inject } from '@angular/core';
import { AllergenCategory } from '../../core/models/product.model';
import { SessionService } from '../../core/services/session.service';

@Component({
  selector: 'glow-profile',
  standalone: true,
  template: `
    <section>
      <h1>Profile</h1>
      @if (session.preferencesStatus() === 'loading') {
        <p role="status">Loading saved preferences...</p>
      } @else if (session.preferencesStatus() === 'saving') {
        <p role="status">Saving preferences...</p>
      } @else if (session.preferencesStatus() === 'error') {
        <p role="alert">Could not sync preferences. Check your connection and try again.</p>
      }
      <fieldset>
        <legend>Ingredient exclusions</legend>
        @for (option of allergenOptions; track option.value) {
          <label>
            <input
              type="checkbox"
              [disabled]="session.preferencesStatus() === 'loading'"
              [checked]="session.excludedAllergens().includes(option.value)"
              (change)="toggleAllergen(option.value)"
            />
            {{ option.label }}
          </label>
        }
      </fieldset>
      <p class="disclaimer"><strong>Not Medical Advice:</strong> GlowLogic is informational and does not replace a dermatologist or medical professional.</p>
    </section>
  `,
  styles: [`
    section { display: grid; gap: 1rem; max-width: 38rem; }
    h1, p { margin: 0; }
    fieldset { display: grid; gap: 0.75rem; padding: 1rem; border: 1px solid #dfe5df; }
    label { display: flex; align-items: center; gap: 0.5rem; }
    .disclaimer { padding: 0.75rem; border-left: 4px solid #28715f; background: #eef4f0; }
  `]
})
export class ProfileComponent {
  readonly session = inject(SessionService);

  readonly allergenOptions: readonly { value: AllergenCategory; label: string }[] = [
    { value: 'fragrance', label: 'Fragrance and fragrance allergens' },
    { value: 'essential_oils', label: 'Essential oils' },
    { value: 'drying_alcohol', label: 'Drying alcohols' },
    { value: 'lanolin', label: 'Lanolin' },
    { value: 'talc', label: 'Talc' },
  ];

  toggleAllergen(category: AllergenCategory): void {
    const selected = this.session.excludedAllergens();
    void this.session.updateExcludedAllergens(
      selected.includes(category)
        ? selected.filter((value) => value !== category)
        : [...selected, category],
    );
  }
}