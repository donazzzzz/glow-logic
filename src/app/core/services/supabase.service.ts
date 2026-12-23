import { Injectable } from "@angular/core";
import { createClient, Session, SupabaseClient } from "@supabase/supabase-js";
import { environment } from "../../../environments/environment.development";

export interface SupabaseAuthResult {
  error: string | null;
  session: Session | null;
  emailConfirmationRequired?: boolean;
}

@Injectable({ providedIn: "root" })
export class SupabaseService {
  readonly url = environment.supabaseUrl;
  readonly anonKey = environment.supabaseAnonKey;
  readonly client: SupabaseClient | null;

  constructor() {
    this.client = this.isConfigured
      ? createClient(this.url, this.anonKey, {
          auth: {
            autoRefreshToken: true,
            persistSession: true,
            detectSessionInUrl: true,
          },
        })
      : null;
  }

  get isConfigured(): boolean {
    if (
      !this.url.trim() ||
      !this.anonKey.trim() ||
      this.url.includes("your-project") ||
      this.anonKey.includes("your-supabase")
    ) {
      return false;
    }

    try {
      const parsedUrl = new URL(this.url);
      return ["http:", "https:"].includes(parsedUrl.protocol);
    } catch {
      return false;
    }
  }

  async signInWithPassword(
    email: string,
    password: string,
  ): Promise<SupabaseAuthResult> {
    if (!this.client) return this.notConfiguredResult();
    const { data, error } = await this.client.auth.signInWithPassword({
      email,
      password,
    });
    return { error: error?.message ?? null, session: data.session };
  }

  async signUpWithPassword(
    email: string,
    password: string,
  ): Promise<SupabaseAuthResult> {
    if (!this.client) return this.notConfiguredResult();
    const { data, error } = await this.client.auth.signUp({
      email,
      password,
      options: {
        emailRedirectTo:
          typeof window === "undefined" ? undefined : window.location.origin,
      },
    });
    return {
      error: error?.message ?? null,
      session: data.session,
      emailConfirmationRequired: !error && !data.session,
    };
  }

  async signOut(): Promise<{ error: string | null }> {
    if (!this.client) return { error: null };
    const { error } = await this.client.auth.signOut();
    return { error: error?.message ?? null };
  }

  private notConfiguredResult(): SupabaseAuthResult {
    return {
      error:
        "Supabase authentication is not configured. Add the project URL and anon key to the local environment.",
      session: null,
    };
  }
}
