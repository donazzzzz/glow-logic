import { Component, inject, signal } from "@angular/core";
import { FormsModule } from "@angular/forms";
import { Router } from "@angular/router";
import { SessionService } from "../../core/services/session.service";

@Component({
  selector: "glow-login",
  standalone: true,
  imports: [FormsModule],
  template: `
    <section class="auth-page" aria-labelledby="auth-title">
      <p class="eyebrow">GLOWLOGIC ACCOUNT</p>
      <h1 id="auth-title">{{ creating() ? "Create account" : "Sign in" }}</h1>
      <p class="intro">
        {{
          creating()
            ? "Save your shelf, routines and exclusions to an account."
            : "Use your email to access your GlowLogic account."
        }}
      </p>

      @if (!session.isConfigured) {
        <p class="configuration-note" role="status">
          Supabase authentication is not configured. Add your project URL and
          public anon key to the app environment to enable sign in.
        </p>
      }

      <form (ngSubmit)="creating() ? createAccount() : signIn()">
        @if (creating()) {
          <label for="auth-name">Name</label>
          <input
            id="auth-name"
            name="name"
            type="text"
            autocomplete="name"
            maxlength="80"
            required
            [ngModel]="name()"
            (ngModelChange)="name.set($event)"
          />
        }

        <label for="auth-email">Email</label>
        <input
          id="auth-email"
          name="email"
          type="email"
          autocomplete="email"
          required
          [ngModel]="email()"
          (ngModelChange)="email.set($event)"
        />

        <label for="auth-password">Password</label>
        <input
          id="auth-password"
          name="password"
          type="password"
          [attr.autocomplete]="creating() ? 'new-password' : 'current-password'"
          required
          [ngModel]="password()"
          (ngModelChange)="password.set($event)"
        />

        <div class="auth-actions">
          <button
            type="submit"
            class="button"
            [disabled]="!session.isConfigured || busy()"
          >
            @if (busy()) {
              {{ creating() ? "Creating account..." : "Signing in..." }}
            } @else {
              {{ creating() ? "Create account" : "Sign in" }}
            }
          </button>
          <button
            type="button"
            class="button secondary secondary-action"
            [disabled]="busy()"
            (click)="switchMode()"
          >
            {{ creating() ? "I already have an account" : "Create an account" }}
          </button>
        </div>

        @if (errorMessage()) {
          <p class="auth-error" role="alert">{{ errorMessage() }}</p>
        }
        @if (statusMessage()) {
          <p class="auth-status" role="status">{{ statusMessage() }}</p>
        }
      </form>
    </section>
  `,
  styles: [
    `
      .auth-page {
        display: grid;
        gap: 0.75rem;
        width: min(100%, 28rem);
        margin: clamp(1.5rem, 8vh, 5rem) auto;
        padding: clamp(1.25rem, 4vw, 2rem);
        border: 1px solid var(--color-border);
        border-radius: var(--radius);
        background: var(--color-surface);
      }
      .eyebrow {
        margin: 0;
        color: var(--color-brand);
        font-size: 0.72rem;
        font-weight: 700;
      }
      h1,
      p {
        margin-top: 0;
      }
      h1 {
        margin-bottom: 0;
        font-family: var(--font-display);
        font-size: 2rem;
      }
      .intro {
        margin-bottom: 0.5rem;
        color: var(--color-muted);
      }
      form {
        display: grid;
        gap: 0.55rem;
      }
      input {
        margin-bottom: 0.45rem;
      }
      label {
        font-size: 0.9rem;
        font-weight: 700;
      }
      .auth-actions {
        display: flex;
        flex-wrap: wrap;
        gap: 0.65rem;
        margin-top: 0.4rem;
      }
      .configuration-note,
      .auth-error,
      .auth-status {
        margin: 0.25rem 0;
        padding: 0.7rem;
        border-radius: var(--radius);
        background: var(--color-accent-soft);
        color: var(--color-ink);
        font-size: 0.84rem;
        line-height: 1.4;
      }
    `,
  ],
})
export class LoginComponent {
  private readonly router = inject(Router);
  readonly session = inject(SessionService);
  readonly creating = signal(false);
  readonly name = signal("");
  readonly email = signal("");
  readonly password = signal("");
  readonly busy = signal(false);
  readonly errorMessage = signal("");
  readonly statusMessage = signal("");

  switchMode(): void {
    this.creating.update((creating) => !creating);
    this.errorMessage.set("");
    this.statusMessage.set("");
  }

  async signIn(): Promise<void> {
    this.errorMessage.set("");
    this.statusMessage.set("");
    if (!this.session.isConfigured) {
      this.errorMessage.set("Supabase authentication is not configured.");
      return;
    }

    this.busy.set(true);
    try {
      const error = await this.session.signInWithPassword(
        this.email().trim(),
        this.password(),
      );
      if (error) {
        this.errorMessage.set(error);
        return;
      }
      await this.router.navigateByUrl("/profile");
    } catch (error) {
      this.errorMessage.set(
        error instanceof Error ? error.message : "Unable to sign in.",
      );
    } finally {
      this.busy.set(false);
    }
  }

  async createAccount(): Promise<void> {
    this.errorMessage.set("");
    this.statusMessage.set("");
    if (!this.session.isConfigured) {
      this.errorMessage.set("Supabase authentication is not configured.");
      return;
    }

    const name = this.name().trim();
    if (!name) {
      this.errorMessage.set("Enter your name to create an account.");
      return;
    }

    this.busy.set(true);
    try {
      const result = await this.session.signUpWithPassword(
        this.email().trim(),
        this.password(),
        name,
      );
      if (result.error) {
        this.errorMessage.set(result.error);
      } else if (result.emailConfirmationRequired) {
        this.statusMessage.set(
          "Account created. Check your email to confirm it before signing in.",
        );
      } else {
        await this.router.navigateByUrl("/profile");
      }
    } catch (error) {
      this.errorMessage.set(
        error instanceof Error ? error.message : "Unable to create account.",
      );
    } finally {
      this.busy.set(false);
    }
  }
}
