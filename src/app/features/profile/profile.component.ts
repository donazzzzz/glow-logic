import { Component, inject, linkedSignal, signal } from "@angular/core";
import { FormsModule } from "@angular/forms";
import { Router } from "@angular/router";
import { AllergenCategory } from "../../core/models/product.model";
import { SessionService } from "../../core/services/session.service";

@Component({
  selector: "glow-profile",
  standalone: true,
  imports: [FormsModule],
  templateUrl: "./profile.component.html",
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
      header {
        margin-bottom: 0.25rem;
      }
      header p {
        margin-top: 0.75rem;
        color: var(--color-muted);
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
        gap: 0.6rem;
      }
      legend {
        padding: 0 0.35rem;
        font-weight: 700;
      }
      .hint {
        grid-column: 1 / -1;
        margin-bottom: 0.25rem;
        color: var(--color-muted);
        font-size: 0.9rem;
      }
      fieldset label {
        display: flex;
        align-items: center;
        gap: 0.65rem;
        min-height: 3rem;
        padding: 0.6rem 0.85rem;
        border: 1px solid var(--color-border-strong);
        border-radius: var(--radius);
        cursor: pointer;
      }
      fieldset label:hover {
        border-color: var(--color-brand);
      }
      fieldset label:has(:checked) {
        border-color: var(--color-accent-dark);
        background: var(--color-accent-soft);
        font-weight: 600;
      }
      fieldset label:has(:disabled) {
        cursor: not-allowed;
        opacity: 0.55;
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
