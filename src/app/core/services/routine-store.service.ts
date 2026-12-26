import { effect, Injectable, Optional, signal } from "@angular/core";
import { Routine } from "../models/routine.model";
import { AccountSaveService } from "./account-save.service";
import { SessionService } from "./session.service";
import { SupabaseService } from "./supabase.service";

@Injectable({ providedIn: "root" })
export class RoutineStoreService {
  readonly routines = signal<Routine[]>([]);
  private loadedUserId: string | null = null;

  constructor(
    @Optional() private readonly supabase: SupabaseService | null = null,
    @Optional() private readonly session: SessionService | null = null,
    private readonly accountSave: AccountSaveService = new AccountSaveService(),
  ) {
    if (this.session) {
      effect(() => {
        const userId = this.session!.userId();
        if (userId === this.loadedUserId) return;
        if (this.loadedUserId) this.accountSave.clearError();
        this.loadedUserId = userId;
        if (!userId) {
          this.routines.set([]);
          return;
        }
        void this.load(userId);
      });
    }
  }

  private async load(userId: string): Promise<void> {
    if (!this.supabase?.client) return;
    const result = await this.supabase.loadRoutines(userId);
    if (!result.error && this.session?.userId() === userId) {
      this.routines.set(result.routines);
    }
  }

  async save(routine: Routine): Promise<boolean> {
    const saved = {
      ...routine,
      id:
        routine.id ??
        `routine-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`,
    };
    this.routines.update((routines) => [...routines, saved]);

    return this.accountSave.save(
      (supabase, userId) => supabase.saveRoutine(userId, saved),
      () =>
        this.routines.update((routines) =>
          routines.filter((candidate) => candidate !== saved),
        ),
      `Could not save the routine "${saved.name}". Check your connection and try again.`,
    );
  }
}
