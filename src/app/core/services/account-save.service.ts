import { Injectable, Optional, signal } from "@angular/core";
import { SessionService } from "./session.service";
import { SupabaseService } from "./supabase.service";

/** Syncs local changes to the signed-in account and reports failed saves. */
@Injectable({ providedIn: "root" })
export class AccountSaveService {
  readonly error = signal("");

  constructor(
    @Optional() private readonly supabase: SupabaseService | null = null,
    @Optional() private readonly session: SessionService | null = null,
  ) {}

  /**
   * Saves a change that is already visible in the app. If the save fails,
   * undoes the change and reports it so the app matches what is stored.
   * Resolves to true without a request when the user is signed out.
   */
  async save(
    request: (
      supabase: SupabaseService,
      userId: string,
    ) => Promise<{ error: string | null }>,
    undo: () => void,
    failureMessage: string,
  ): Promise<boolean> {
    this.clearError();
    const userId = this.session?.userId();
    if (!userId || !this.supabase) return true;

    let failed: boolean;
    try {
      failed = (await request(this.supabase, userId)).error !== null;
    } catch {
      failed = true;
    }
    if (!failed) return true;

    if (this.session?.userId() === userId) {
      undo();
      this.error.set(failureMessage);
    }
    return false;
  }

  clearError(): void {
    this.error.set("");
  }
}
