import { inject, Injectable, signal } from "@angular/core";
import type { Session } from "@supabase/supabase-js";
import { AllergenCategory } from "../models/product.model";
import { SupabaseService } from "./supabase.service";

export type PreferencesStatus = "loading" | "ready" | "saving" | "error";

@Injectable({ providedIn: "root" })
export class SessionService {
  readonly isAuthenticated = signal(false);
  readonly userId = signal<string | null>(null);
  readonly excludedAllergens = signal<AllergenCategory[]>([]);
  readonly preferencesStatus = signal<PreferencesStatus>("ready");
  readonly userEmail = signal<string | null>(null);
  readonly userName = signal<string | null>(null);
  readonly authReady = signal(false);
  readonly isConfigured: boolean;
  readonly initialized: Promise<void>;

  private readonly supabase = inject(SupabaseService);
  private activeUserId: string | null = null;
  private preferenceLoadVersion = 0;
  private preferenceSaveVersion = 0;
  private preferenceSaveQueue: Promise<void> = Promise.resolve();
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
    name: string,
  ): Promise<{ error: string | null; emailConfirmationRequired: boolean }> {
    const result = await this.supabase.signUpWithPassword(
      email,
      password,
      name,
    );
    if (result.session) this.setSession(result.session);
    return {
      error: result.error,
      emailConfirmationRequired: result.emailConfirmationRequired ?? false,
    };
  }

  async updateName(name: string): Promise<string | null> {
    const { error } = await this.supabase.updateName(name);
    if (!error) this.userName.set(name);
    return error;
  }

  async signOut(): Promise<string | null> {
    const result = await this.supabase.signOut();
    if (!result.error) this.setSession(null);
    return result.error;
  }

  async updateExcludedAllergens(
    categories: readonly AllergenCategory[],
  ): Promise<void> {
    const selected = [...new Set(categories)];
    this.excludedAllergens.set(selected);

    const userId = this.activeUserId;
    if (!userId) return;

    const saveVersion = ++this.preferenceSaveVersion;
    this.preferencesStatus.set("saving");
    this.preferenceSaveQueue = this.preferenceSaveQueue
      .then(async () => {
        if (
          this.activeUserId !== userId ||
          saveVersion !== this.preferenceSaveVersion
        ) {
          return;
        }

        const result = await this.supabase.saveExcludedAllergens(
          userId,
          selected,
        );
        if (
          this.activeUserId === userId &&
          saveVersion === this.preferenceSaveVersion
        ) {
          this.preferencesStatus.set(result.error ? "error" : "ready");
        }
      })
      .catch(() => {
        if (
          this.activeUserId === userId &&
          saveVersion === this.preferenceSaveVersion
        ) {
          this.preferencesStatus.set("error");
        }
      });

    await this.preferenceSaveQueue;
  }

  private setSession(session: Session | null): void {
    this.isAuthenticated.set(session !== null);
    this.userEmail.set(session?.user.email ?? null);
    this.userId.set(session?.user.id ?? null);
    const name: unknown = session?.user.user_metadata?.["display_name"];
    this.userName.set(typeof name === "string" && name.trim() ? name : null);
    this.authReady.set(true);

    const userId = session?.user.id ?? null;
    if (userId === this.activeUserId) return;

    this.activeUserId = userId;
    this.preferenceLoadVersion += 1;
    this.preferenceSaveVersion += 1;
    this.excludedAllergens.set([]);

    if (!userId) {
      this.preferencesStatus.set("ready");
      return;
    }

    const loadVersion = this.preferenceLoadVersion;
    this.preferencesStatus.set("loading");
    void this.supabase
      .loadExcludedAllergens(userId)
      .then(({ categories, error }) => {
        if (
          this.activeUserId !== userId ||
          loadVersion !== this.preferenceLoadVersion
        ) {
          return;
        }
        if (!error) this.excludedAllergens.set(categories);
        this.preferencesStatus.set(error ? "error" : "ready");
      })
      .catch(() => {
        if (
          this.activeUserId === userId &&
          loadVersion === this.preferenceLoadVersion
        ) {
          this.preferencesStatus.set("error");
        }
      });
  }
}
