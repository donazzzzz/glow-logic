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

  /** Adds a new routine, or replaces the saved one with the same id. */
  async save(routine: Routine): Promise<boolean> {
    const saved = {
      ...routine,
      id:
        routine.id ??
        `routine-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`,
    };
    const previous = this.routines().find(({ id }) => id === saved.id);
    this.routines.update((routines) =>
      previous
        ? routines.map((item) => (item === previous ? saved : item))
        : [...routines, saved],
    );

    return this.accountSave.save(
      (supabase, userId) => supabase.saveRoutine(userId, saved),
      () =>
        this.routines.update((routines) =>
          previous
            ? routines.map((item) => (item === saved ? previous : item))
            : routines.filter((item) => item !== saved),
        ),
      `Could not save the routine "${saved.name}". Check your connection and try again.`,
    );
  }

  async remove(routineId: string): Promise<boolean> {
    const index = this.routines().findIndex(({ id }) => id === routineId);
    if (index < 0) return true;
    const removed = this.routines()[index];
    this.routines.update((routines) =>
      routines.filter((item) => item !== removed),
    );

    return this.accountSave.save(
      (supabase, userId) => supabase.removeRoutine(userId, routineId),
      () =>
        this.routines.update((routines) => [
          ...routines.slice(0, index),
          removed,
          ...routines.slice(index),
        ]),
      `Could not delete the routine "${removed.name}". Check your connection and try again.`,
    );
  }
}
