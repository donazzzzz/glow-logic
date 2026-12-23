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
    };

    return { supabase, saved };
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
});