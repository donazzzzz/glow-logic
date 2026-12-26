import { Component, inject, linkedSignal, signal } from "@angular/core";
import { FormsModule } from "@angular/forms";
import { Router } from "@angular/router";
import { AllergenCategory } from "../../core/models/product.model";
import { SessionService } from "../../core/services/session.service";

@Component({
  selector: "glow-profile",
  standalone: true,
  imports: [FormsModule],
  template: `
    <section>
      <h1>Profile</h1>
      <form (ngSubmit)="saveName()">
        <label for="profile-name">Name</label>
        <div class="name-row">
          <input
            id="profile-name"
            name="name"
            type="text"
            autocomplete="name"
            maxlength="80"
            required
            [ngModel]="name()"
            (ngModelChange)="name.set($event)"
          />
          <button
            type="submit"
            class="button"
            [disabled]="savingName() || !name().trim()"
          >
            {{ savingName() ? "Saving..." : "Save name" }}
          </button>
        </div>
        @if (nameMessage()) {
          <p role="status">{{ nameMessage() }}</p>
        }
      </form>
      @if (session.preferencesStatus() === "loading") {
        <p role="status">Loading saved preferences...</p>
      } @else if (session.preferencesStatus() === "saving") {
        <p role="status">Saving preferences...</p>
      } @else if (session.preferencesLoadFailed()) {
        <div class="load-error">
          <p role="alert">
            Your saved exclusions could not be loaded. Check your connection.
          </p>
          <button
            type="button"
            class="button"
            (click)="session.loadPreferences()"
          >
            Try again
          </button>
        </div>
      } @else if (session.preferencesStatus() === "error") {
        <p role="alert">
          Could not sync preferences. Check your connection and try again.
        </p>
      }
      <fieldset>
        <legend>Ingredient exclusions</legend>
        <p class="hint">
          Choose what you avoid. Your shelf and routines are checked for it.
        </p>
        @for (option of allergenOptions; track option.value) {
          <label>
            <input
              type="checkbox"
              [disabled]="
                session.preferencesStatus() === 'loading' ||
                session.preferencesLoadFailed()
              "
              [checked]="session.excludedAllergens().includes(option.value)"
              (change)="toggleAllergen(option.value)"
            />
            {{ option.label }}
          </label>
        }
      </fieldset>
      <div class="account">
        @if (session.userEmail()) {
          <p>Signed in as {{ session.userEmail() }}</p>
        }
        <button type="button" class="button secondary" (click)="signOut()">
          Sign out
        </button>
        @if (signOutError()) {
          <p role="alert">{{ signOutError() }}</p>
        }
      </div>
    </section>
  `,
  styles: [
    `
      section {
        display: grid;
        gap: 1.25rem;
        max-width: 44rem;
      }
      h1,
      p {
        margin: 0;
      }
      form,
      fieldset,
      .account {
        min-width: 0;
        margin: 0;
        padding: 1rem;
        border: 1px solid var(--color-border);
        border-radius: var(--radius);
        background: var(--color-surface);
      }
      form {
        display: grid;
        gap: 0.4rem;
      }
      form label {
        font-weight: 700;
      }
      .name-row {
        display: flex;
        flex-wrap: wrap;
        gap: 0.65rem;
      }
      .name-row input {
        flex: 1 1 12rem;
        width: auto;
        min-width: 0;
      }
      fieldset {
        display: grid;
        grid-template-columns: repeat(auto-fit, minmax(min(100%, 17rem), 1fr));
        gap: 0 1rem;
      }
      legend {
        padding: 0 0.35rem;
        font-weight: 700;
      }
      .hint {
        grid-column: 1 / -1;
        margin-bottom: 0.5rem;
        color: var(--color-muted);
        font-size: 0.9rem;
      }
      fieldset label {
        display: flex;
        align-items: center;
        gap: 0.65rem;
        min-height: 2.75rem;
        cursor: pointer;
      }
      input[type="checkbox"] {
        flex-shrink: 0;
        width: 1.2rem;
        height: 1.2rem;
        margin: 0;
        accent-color: var(--color-brand-dark);
      }
      .load-error {
        display: grid;
        justify-items: start;
        gap: 0.75rem;
      }
      .account {
        display: grid;
        justify-items: start;
        gap: 0.75rem;
        overflow-wrap: anywhere;
      }
    `,
  ],
})
export class ProfileComponent {
  readonly session = inject(SessionService);
  private readonly router = inject(Router);
  readonly name = linkedSignal(() => this.session.userName() ?? "");
  readonly savingName = signal(false);
  readonly nameMessage = signal("");
  readonly signOutError = signal("");

  readonly allergenOptions: readonly {
    value: AllergenCategory;
    label: string;
  }[] = [
    { value: "fragrance", label: "Fragrance and fragrance allergens" },
    { value: "essential_oils", label: "Essential oils" },
    { value: "drying_alcohol", label: "Drying alcohols" },
    { value: "lanolin", label: "Lanolin" },
    { value: "talc", label: "Talc" },
    { value: "parabens", label: "Parabens" },
    { value: "sulfates", label: "Sulfate cleansers" },
    { value: "bee_products", label: "Propolis and bee products" },
    { value: "dyes", label: "Dyes" },
    { value: "metals", label: "Metals" },
    { value: "propylene_glycol", label: "Propylene glycol" },
  ];

  async saveName(): Promise<void> {
    const name = this.name().trim();
    if (!name || this.savingName()) return;
    this.nameMessage.set("");
    this.savingName.set(true);
    const error = await this.session.updateName(name).catch(() => "failed");
    this.savingName.set(false);
    this.nameMessage.set(
      error
        ? "Could not save your name. Check your connection and try again."
        : "Name saved.",
    );
  }

  async signOut(): Promise<void> {
    this.signOutError.set("");
    const error = await this.session.signOut().catch(() => "failed");
    if (error)
      this.signOutError.set(
        "Could not sign out. Check your connection and try again.",
      );
    else await this.router.navigateByUrl("/login");
  }

  toggleAllergen(category: AllergenCategory): void {
    const selected = this.session.excludedAllergens();
    void this.session.updateExcludedAllergens(
      selected.includes(category)
        ? selected.filter((value) => value !== category)
        : [...selected, category],
    );
  }
}
