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
  let removeRoutine: ReturnType<typeof vi.fn>;

  function createStore(userId: string | null): RoutineStoreService {
    saveRoutine = vi.fn().mockResolvedValue({ error: null });
    removeRoutine = vi.fn().mockResolvedValue({ error: null });
    TestBed.configureTestingModule({
      providers: [
        {
          provide: SupabaseService,
          useValue: { client: null, saveRoutine, removeRoutine },
        },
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

  it("replaces an edited routine in place and restores it when saving fails", async () => {
    const store = createStore("user-123");
    await store.save({ ...routine, id: "a", name: "First" });
    await store.save({ ...routine, id: "b", name: "Second" });
    const names = () => store.routines().map(({ name }) => name);

    expect(await store.save({ ...routine, id: "a", name: "Renamed" })).toBe(
      true,
    );
    expect(names()).toEqual(["Renamed", "Second"]);

    saveRoutine.mockResolvedValue({ error: "offline" });
    expect(await store.save({ ...routine, id: "a", name: "Lost" })).toBe(false);
    expect(names()).toEqual(["Renamed", "Second"]);
  });

  it("deletes a routine and puts it back in place when deleting fails", async () => {
    const store = createStore("user-123");
    for (const id of ["a", "b", "c"]) await store.save({ ...routine, id });
    const ids = () => store.routines().map(({ id }) => id);

    expect(await store.remove("a")).toBe(true);
    expect(removeRoutine).toHaveBeenCalledWith("user-123", "a");
    expect(ids()).toEqual(["b", "c"]);

    removeRoutine.mockResolvedValue({ error: "offline" });
    expect(await store.remove("b")).toBe(false);
    expect(ids()).toEqual(["b", "c"]);
    expect(TestBed.inject(AccountSaveService).error()).toContain(
      "Could not delete the routine",
    );
  });

  it("reports a failed load, and keeps a routine saved while loading", async () => {
    const stored = { ...routine, id: "stored", name: "Stored" };
    const loadRoutines = vi
      .fn()
      .mockResolvedValueOnce({ routines: [], error: "offline" })
      .mockResolvedValue({ routines: [stored], error: null });
    TestBed.configureTestingModule({
      providers: [
        {
          provide: SupabaseService,
          useValue: {
            client: {},
            loadRoutines,
            saveRoutine: vi.fn().mockResolvedValue({ error: null }),
          },
        },
        { provide: SessionService, useValue: { userId: signal("user-123") } },
      ],
    });
    const store = TestBed.inject(RoutineStoreService);
    TestBed.tick();
    await vi.waitFor(() => expect(store.loadStatus()).toBe("error"));

    store.reload();
    await store.save(routine);

    expect(store.loadStatus()).toBe("ready");
    expect(store.routines().map(({ name }) => name)).toEqual([
      "Stored",
      "Weekday morning",
    ]);
  });
});
