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
      <h1 id="auth-title">Sign in</h1>
      <p class="intro">Use your email to access your GlowLogic account.</p>

      @if (!session.isConfigured) {
        <p class="configuration-note" role="status">
          Supabase authentication is not configured. Add your project URL and
          public anon key to the local environment to enable sign in.
        </p>
      }

      <form (ngSubmit)="signIn()">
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
          autocomplete="current-password"
          required
          [ngModel]="password()"
          (ngModelChange)="password.set($event)"
        />

        <div class="auth-actions">
          <button type="submit" [disabled]="!session.isConfigured || busy()">
            {{ busy() ? "Signing in..." : "Sign in" }}
          </button>
          <button
            type="button"
            class="secondary-action"
            [disabled]="!session.isConfigured || busy()"
            (click)="createAccount()"
          >
            Create account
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
        width: 100%;
        min-height: 2.8rem;
        margin-bottom: 0.45rem;
        padding: 0.65rem 0.75rem;
        border: 1px solid var(--color-border-strong);
        background: #fff;
      }
      .auth-actions {
        display: flex;
        flex-wrap: wrap;
        gap: 0.65rem;
        margin-top: 0.4rem;
      }
      .auth-actions button {
        min-height: 2.75rem;
        padding: 0.65rem 0.9rem;
        border: 1px solid var(--color-brand-dark);
        background: var(--color-brand-dark);
        color: #fff;
        font-weight: 700;
      }
      .auth-actions .secondary-action {
        background: transparent;
        color: var(--color-brand-dark);
      }
      .auth-actions button:disabled {
        cursor: not-allowed;
        opacity: 0.55;
      }
      .configuration-note,
      .auth-error,
      .auth-status {
        margin: 0.25rem 0;
        padding: 0.7rem;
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
  readonly email = signal("");
  readonly password = signal("");
  readonly busy = signal(false);
  readonly errorMessage = signal("");
  readonly statusMessage = signal("");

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
      await this.router.navigateByUrl("/catalog");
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

    this.busy.set(true);
    try {
      const result = await this.session.signUpWithPassword(
        this.email().trim(),
        this.password(),
      );
      if (result.error) {
        this.errorMessage.set(result.error);
      } else if (result.emailConfirmationRequired) {
        this.statusMessage.set(
          "Account created. Check your email to confirm it before signing in.",
        );
      } else {
        await this.router.navigateByUrl("/catalog");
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
