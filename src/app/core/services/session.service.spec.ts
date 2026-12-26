import { TestBed } from "@angular/core/testing";
import type { Session } from "@supabase/supabase-js";
import { SupabaseService } from "./supabase.service";
import { SessionService } from "./session.service";

describe("SessionService profile preferences", () => {
  function createSupabaseMock() {
    const session = {
      user: { id: "user-123", email: "person@example.com" },
    } as Session;
    const saved: { userId: string; categories: readonly string[] }[] = [];
    const supabase = {
      isConfigured: true,
      client: {
        auth: {
          onAuthStateChange: () => ({
            data: { subscription: { unsubscribe: () => undefined } },
          }),
          getSession: async () => ({ data: { session }, error: null }),
        },
      },
      loadExcludedAllergens: async () => ({
        categories: ["fragrance" as const],
        error: null,
      }),
      saveExcludedAllergens: async (
        userId: string,
        categories: readonly string[],
      ) => {
        saved.push({ userId, categories });
        return { error: null };
      },
      signOut: async () => ({ error: null }),
      updateName: async (name: string) => ({
        error: name === "Fail" ? "offline" : null,
      }),
    };

    return { supabase, saved, session };
  }

  it("loads and saves exclusions for the authenticated user and clears on sign-out", async () => {
    const { supabase, saved } = createSupabaseMock();
    TestBed.configureTestingModule({
      providers: [{ provide: SupabaseService, useValue: supabase }],
    });

    const service = TestBed.inject(SessionService);
    await service.initialized;

    expect(service.excludedAllergens()).toEqual(["fragrance"]);

    await service.updateExcludedAllergens(["talc", "fragrance", "talc"]);
    expect(saved).toEqual([
      { userId: "user-123", categories: ["talc", "fragrance"] },
    ]);

    await service.signOut();
    expect(service.excludedAllergens()).toEqual([]);
    expect(service.isAuthenticated()).toBe(false);
  });

  it("marks exclusions as unknown when they fail to load, until a retry works", async () => {
    const { supabase } = createSupabaseMock();
    const load = vi
      .fn()
      .mockResolvedValueOnce({ categories: [], error: "offline" })
      .mockResolvedValue({ categories: ["talc"], error: null });
    TestBed.configureTestingModule({
      providers: [
        {
          provide: SupabaseService,
          useValue: { ...supabase, loadExcludedAllergens: load },
        },
      ],
    });
    const service = TestBed.inject(SessionService);
    await vi.waitFor(() => expect(service.preferencesLoadFailed()).toBe(true));
    expect(service.preferencesStatus()).toBe("error");

    await service.loadPreferences();

    expect(service.preferencesLoadFailed()).toBe(false);
    expect(service.excludedAllergens()).toEqual(["talc"]);
  });

  it("reads the account name and keeps the old one when an update fails", async () => {
    const { supabase, session } = createSupabaseMock();
    session.user.user_metadata = { display_name: "Ana" };
    TestBed.configureTestingModule({
      providers: [{ provide: SupabaseService, useValue: supabase }],
    });
    const service = TestBed.inject(SessionService);
    await service.initialized;
    expect(service.userName()).toBe("Ana");

    expect(await service.updateName("Fail")).toBe("offline");
    expect(service.userName()).toBe("Ana");

    expect(await service.updateName("Marija")).toBeNull();
    expect(service.userName()).toBe("Marija");

    await service.signOut();
    expect(service.userName()).toBeNull();
  });
});
