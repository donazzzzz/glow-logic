import { signal } from "@angular/core";
import { TestBed } from "@angular/core/testing";
import { Routine } from "../models/routine.model";
import { AccountSaveService } from "./account-save.service";
import { RoutineStoreService } from "./routine-store.service";
import { SessionService } from "./session.service";
import { SupabaseService } from "./supabase.service";

const routine: Routine = { name: "Weekday morning", period: "am", slots: [] };

describe("RoutineStoreService", () => {
  let saveRoutine: ReturnType<typeof vi.fn>;

  function createStore(userId: string | null): RoutineStoreService {
    saveRoutine = vi.fn().mockResolvedValue({ error: null });
    TestBed.configureTestingModule({
      providers: [
        { provide: SupabaseService, useValue: { client: null, saveRoutine } },
        { provide: SessionService, useValue: { userId: signal(userId) } },
      ],
    });
    const store = TestBed.inject(RoutineStoreService);
    TestBed.tick();
    return store;
  }

  it("keeps a routine that was saved to the account", async () => {
    const store = createStore("user-123");

    expect(await store.save(routine)).toBe(true);

    expect(saveRoutine).toHaveBeenCalledWith("user-123", store.routines()[0]);
    expect(store.routines()).toMatchObject([routine]);
    expect(TestBed.inject(AccountSaveService).error()).toBe("");
  });

  it("removes and reports only the routine that failed to save", async () => {
    const store = createStore("user-123");
    await store.save({ ...routine, name: "Evening" });
    saveRoutine.mockResolvedValue({ error: "permission denied" });

    expect(await store.save(routine)).toBe(false);

    expect(store.routines().map(({ name }) => name)).toEqual(["Evening"]);
    expect(TestBed.inject(AccountSaveService).error()).toContain(
      'Could not save the routine "Weekday morning"',
    );
  });

  it("keeps signed-out routines locally without contacting the account", async () => {
    const store = createStore(null);

    expect(await store.save(routine)).toBe(true);

    expect(store.routines()).toHaveLength(1);
    expect(saveRoutine).not.toHaveBeenCalled();
  });
});
