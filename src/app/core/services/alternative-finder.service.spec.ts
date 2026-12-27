import { TestBed } from "@angular/core/testing";
import seed from "../../../../supabase/seed/products.json";
import { AllergenCategory, Product } from "../models/product.model";
import { Routine, RoutinePeriod, RoutineStep } from "../models/routine.model";
import { AlternativeFinderService } from "./alternative-finder.service";
import { CompatibilityEngineService } from "./compatibility-engine.service";
import { InciParserService } from "./inci-parser.service";

describe("AlternativeFinderService", () => {
  const parser = new InciParserService();
  const catalog = seed.map((item) => {
    const parsed = parser.parse(item.ingredientsRaw);
    return {
      ...item,
      baseType: parsed.baseType,
      detectedActives: parsed.actives,
      detectedAllergens: parsed.allergens,
    } as Product;
  });
  const byId = (id: string) => catalog.find((product) => product.id === id)!;

  function setup(
    products: Partial<Record<RoutineStep, Product | null>>,
    excluded: AllergenCategory[] = [],
    period: RoutinePeriod = "pm",
    from: Product[] = catalog,
  ) {
    const engine = TestBed.inject(CompatibilityEngineService);
    const routine: Routine = {
      name: "Test",
      period,
      slots: Object.entries(products).map(([step, product]) => ({
        step: step as RoutineStep,
        product,
      })),
    };
    const warnings = engine.evaluate(routine, excluded);
    const alternatives = TestBed.inject(AlternativeFinderService).find(
      routine,
      warnings,
      from,
      excluded,
    );
    const warningsWith = (step: RoutineStep, product: Product) =>
      engine.evaluate(
        {
          ...routine,
          slots: routine.slots.map((slot) =>
            slot.step === step ? { step, product } : slot,
          ),
        },
        excluded,
      );
    return { warnings, alternatives, warningsWith };
  }

  it("offers same-step products that solve a base conflict from either side", () => {
    const { warnings, alternatives, warningsWith } = setup({
      primer: byId("makeup-001"),
      foundation: byId("makeup-024"),
    });
    expect(warnings).toHaveLength(1);
    expect(alternatives.map(({ step }) => step)).toEqual([
      "primer",
      "foundation",
    ]);
    for (const { step, options } of alternatives) {
      expect(options.length).toBeGreaterThan(0);
      for (const option of options) {
        expect(option.routineStep).toBe(step);
        expect(option.baseType).not.toBe("unknown");
        expect(warningsWith(step, option)).toEqual([]);
      }
    }
  });

  it("solves active conflicts without offering another conflicting product", () => {
    const { alternatives, warningsWith } = setup({
      toner: byId("skincare-028"),
      serum: byId("skincare-048"),
    });
    expect(alternatives.map(({ step }) => step)).toEqual(["toner", "serum"]);
    for (const { step, options } of alternatives) {
      expect(options.length).toBeGreaterThan(0);
      for (const option of options) {
        expect(warningsWith(step, option)).toEqual([]);
      }
    }
  });

  it("keeps to the same kind of product and leaves out avoided ingredients", () => {
    const mascara: Product = {
      ...byId("makeup-100"),
      id: "scented-mascara",
      name: "Scented Mascara",
      ingredientsRaw: "Aqua, Glycerin, Parfum",
    };
    const { alternatives } = setup({ "eyes-brows": mascara }, ["fragrance"]);
    const [{ options }] = alternatives;

    expect(options.length).toBeGreaterThan(0);
    for (const option of options) {
      expect(option.name).toMatch(/mascara/i);
      expect(option.detectedAllergens).not.toContain("fragrance");
    }
  });

  it("treats a lip pencil as a lip liner", () => {
    const liner: Product = {
      ...byId("makeup-126"),
      id: "scented-liner",
      ingredientsRaw: "Ricinus Communis Seed Oil, Candelilla Wax, Parfum",
    };
    const { alternatives } = setup({ lips: liner }, ["fragrance"], "pm", [
      liner,
      byId("makeup-117"),
      byId("makeup-125"),
    ]);
    expect(alternatives[0].options.map(({ id }) => id)).toEqual(["makeup-125"]);
  });

  it("suggests an SPF when a morning routine with a retinoid has none", () => {
    const { alternatives } = setup(
      { serum: byId("skincare-048"), spf: null },
      [],
      "am",
    );
    expect(alternatives).toHaveLength(1);
    expect(alternatives[0].step).toBe("spf");
    expect(alternatives[0].replaces).toBeNull();
    expect(alternatives[0].options.length).toBeGreaterThan(0);
  });

  it("says so when nothing fits and never offers products it cannot check", () => {
    const scented: Product = {
      ...byId("skincare-080"),
      id: "scented",
      ingredientsRaw: "Aqua, Glycerin, Parfum",
    };
    const { alternatives } = setup(
      { moisturizer: scented },
      ["fragrance"],
      "pm",
      [
        scented,
        { ...scented, id: "also-scented" },
        { ...scented, id: "no-list", ingredientsRaw: null },
        {
          ...scented,
          id: "unknown-base",
          baseType: "unknown",
          ingredientsRaw: "Glycerin, Panthenol, Niacinamide",
        },
      ],
    );
    expect(alternatives).toHaveLength(1);
    expect(alternatives[0].options).toEqual([]);
  });

  it("offers nothing without warnings or for an expired product", () => {
    expect(setup({ serum: byId("skincare-043") }).alternatives).toEqual([]);

    const { warnings, alternatives } = setup({
      serum: { ...byId("skincare-043"), openedAt: "2020-01-01" },
    });
    expect(warnings).toHaveLength(1);
    expect(alternatives).toEqual([]);
  });
});
