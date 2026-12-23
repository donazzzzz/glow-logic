import { inject, Injectable, signal } from "@angular/core";
import type { Session } from "@supabase/supabase-js";
import { AllergenCategory } from "../models/product.model";
import { SupabaseService } from "./supabase.service";

@Injectable({ providedIn: "root" })
export class SessionService {
  readonly isAuthenticated = signal(false);
  readonly excludedAllergens = signal<AllergenCategory[]>([]);
  readonly userEmail = signal<string | null>(null);
  readonly authReady = signal(false);
  readonly isConfigured: boolean;
  readonly initialized: Promise<void>;

  private readonly supabase = inject(SupabaseService);
  private finishInitialization!: () => void;

  constructor() {
    this.isConfigured = this.supabase.isConfigured;
    this.initialized = new Promise((resolve) => {
      this.finishInitialization = resolve;
    });

    if (!this.supabase.client) {
      this.authReady.set(true);
      this.finishInitialization();
      return;
    }

    this.supabase.client.auth.onAuthStateChange((_event, session) => {
      this.setSession(session);
      this.finishInitialization();
    });

    void this.supabase.client.auth
      .getSession()
      .then(({ data, error }) => {
        if (!error) this.setSession(data.session);
        this.finishInitialization();
      })
      .catch(() => this.finishInitialization());
  }

  async signInWithPassword(
    email: string,
    password: string,
  ): Promise<string | null> {
    const result = await this.supabase.signInWithPassword(email, password);
    if (result.session) this.setSession(result.session);
    return result.error;
  }

  async signUpWithPassword(
    email: string,
    password: string,
  ): Promise<{ error: string | null; emailConfirmationRequired: boolean }> {
    const result = await this.supabase.signUpWithPassword(email, password);
    if (result.session) this.setSession(result.session);
    return {
      error: result.error,
      emailConfirmationRequired: result.emailConfirmationRequired ?? false,
    };
  }

  async signOut(): Promise<string | null> {
    const result = await this.supabase.signOut();
    if (!result.error) this.setSession(null);
    return result.error;
  }

  private setSession(session: Session | null): void {
    this.isAuthenticated.set(session !== null);
    this.userEmail.set(session?.user.email ?? null);
    this.authReady.set(true);
  }
}
