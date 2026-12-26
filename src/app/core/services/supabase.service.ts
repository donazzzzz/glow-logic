import { Injectable } from "@angular/core";
import { createClient, Session, SupabaseClient } from "@supabase/supabase-js";
import {
  ALLERGEN_CATEGORIES,
  AllergenCategory,
  ShelfItem,
} from "../models/product.model";
import { Routine } from "../models/routine.model";
import { environment } from "../../../environments/environment.development";

function isAllergenCategory(value: unknown): value is AllergenCategory {
  return ALLERGEN_CATEGORIES.includes(value as AllergenCategory);
}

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
    name: string,
  ): Promise<SupabaseAuthResult> {
    if (!this.client) return this.notConfiguredResult();
    const { data, error } = await this.client.auth.signUp({
      email,
      password,
      options: {
        data: { display_name: name },
        emailRedirectTo:
          typeof window === "undefined"
            ? undefined
            : `${window.location.origin}/profile`,
      },
    });
    return {
      error: error?.message ?? null,
      session: data.session,
      emailConfirmationRequired: !error && !data.session,
    };
  }

  async updateName(name: string): Promise<{ error: string | null }> {
    if (!this.client) return { error: "Supabase is not configured." };
    const { error } = await this.client.auth.updateUser({
      data: { display_name: name },
    });
    return { error: error?.message ?? null };
  }

  async signOut(): Promise<{ error: string | null }> {
    if (!this.client) return { error: null };
    const { error } = await this.client.auth.signOut();
    return { error: error?.message ?? null };
  }

  async loadExcludedAllergens(
    userId: string,
  ): Promise<{ categories: AllergenCategory[]; error: string | null }> {
    if (!this.client)
      return { categories: [], error: "Supabase is not configured." };

    const { data, error } = await this.client
      .from("user_preferences")
      .select("excluded_allergens")
      .eq("user_id", userId)
      .maybeSingle();

    const stored = data?.excluded_allergens;
    const categories = Array.isArray(stored)
      ? stored.filter(isAllergenCategory)
      : [];

    return { categories, error: error?.message ?? null };
  }

  async saveExcludedAllergens(
    userId: string,
    categories: readonly AllergenCategory[],
  ): Promise<{ error: string | null }> {
    if (!this.client) return { error: "Supabase is not configured." };

    const { error } = await this.client.from("user_preferences").upsert(
      {
        user_id: userId,
        excluded_allergens: [...new Set(categories)],
      },
      { onConflict: "user_id" },
    );

    return { error: error?.message ?? null };
  }

  async loadShelf(
    userId: string,
  ): Promise<{ items: ShelfItem[]; error: string | null }> {
    if (!this.client)
      return { items: [], error: "Supabase is not configured." };

    const { data, error } = await this.client
      .from("shelf_items")
      .select("id, product, added_at, notes")
      .eq("user_id", userId)
      .order("added_at", { ascending: true });

    const items = (data ?? []).map((row) => ({
      id: String(row.id),
      product: row.product as ShelfItem["product"],
      addedAt: String(row.added_at),
      notes: typeof row.notes === "string" ? row.notes : undefined,
    }));

    return { items, error: error?.message ?? null };
  }

  async saveShelfItem(
    userId: string,
    item: ShelfItem,
  ): Promise<{ error: string | null }> {
    if (!this.client) return { error: "Supabase is not configured." };
    const { error } = await this.client.from("shelf_items").upsert(
      {
        id: item.id,
        user_id: userId,
        product: item.product,
        added_at: item.addedAt,
        notes: item.notes ?? null,
      },
      { onConflict: "id,user_id" },
    );
    return { error: error?.message ?? null };
  }

  async removeShelfItem(
    userId: string,
    itemId: string,
  ): Promise<{ error: string | null }> {
    if (!this.client) return { error: "Supabase is not configured." };
    const { error } = await this.client
      .from("shelf_items")
      .delete()
      .eq("user_id", userId)
      .eq("id", itemId);
    return { error: error?.message ?? null };
  }

  async loadRoutines(
    userId: string,
  ): Promise<{ routines: Routine[]; error: string | null }> {
    if (!this.client)
      return { routines: [], error: "Supabase is not configured." };

    const { data, error } = await this.client
      .from("routines")
      .select("id, name, period, slots, created_at")
      .eq("user_id", userId)
      .order("created_at", { ascending: true });

    const routines = (data ?? []).map((row) => ({
      id: String(row.id),
      name: String(row.name),
      period: row.period === "pm" ? ("pm" as const) : ("am" as const),
      slots: Array.isArray(row.slots) ? row.slots : [],
    }));

    return { routines, error: error?.message ?? null };
  }

  async saveRoutine(
    userId: string,
    routine: Routine,
  ): Promise<{ error: string | null }> {
    if (!this.client) return { error: "Supabase is not configured." };
    const id =
      routine.id ??
      `routine-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
    routine.id = id;
    const { error } = await this.client.from("routines").upsert(
      {
        id,
        user_id: userId,
        name: routine.name,
        period: routine.period,
        slots: routine.slots,
      },
      { onConflict: "id" },
    );
    return { error: error?.message ?? null };
  }

  async removeRoutine(
    userId: string,
    routineId: string,
  ): Promise<{ error: string | null }> {
    if (!this.client) return { error: "Supabase is not configured." };
    const { error } = await this.client
      .from("routines")
      .delete()
      .eq("user_id", userId)
      .eq("id", routineId);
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
