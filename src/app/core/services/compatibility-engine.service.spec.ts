import { TestBed } from "@angular/core/testing";
import { Product } from "../models/product.model";
import { Routine, RoutineSlot, RoutineStep } from "../models/routine.model";
import { CompatibilityEngineService } from "./compatibility-engine.service";

describe("CompatibilityEngineService", () => {
  let engine: CompatibilityEngineService;

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [CompatibilityEngineService] });
    engine = TestBed.inject(CompatibilityEngineService);
  });

  function product(
    id: string,
    name: string,
    ingredientsRaw: string,
    overrides: Partial<Product> = {},
  ): Product {
    return {
      id,
      name,
      brand: "Test Brand",
      category: "makeup",
      baseType: "unknown",
      ingredientsRaw,
      dataSource: "Test fixture",
      detectedActives: [],
      detectedAllergens: [],
      ...overrides,
    };
  }

  function routine(
    slots: RoutineSlot[],
    period: Routine["period"] = "pm",
  ): Routine {
    return { name: "Test routine", period, slots };
  }

  it("flags fragrance/linalool exclusions on lip products with accessible severity and source", () => {
    const lipProduct = product(
      "lip-1",
      "Tinted Lip Balm",
      "Squalane, Tocopherol, Parfum, Linalool",
    );
    const warnings = engine.evaluate(
      routine([{ step: "lips", product: lipProduct }]),
      ["fragrance"],
    );
    const warning = warnings.find(
      (item) => item.id === "excluded-allergen-fragrance-lip-1",
    );

    expect(warning).toBeDefined();
    expect(warning?.severity).toBe("high");
    expect(warning?.severityLabel).toBe("High Risk");
    expect(warning?.explanation).toContain("parfum, linalool");
    expect(warning?.sourceLabel).toBeTruthy();
    expect(warning?.sourceUrl).toMatch(/^https:\/\//);
  });

  it("flags drying alcohol and lanolin exclusions on eyes and brows products", () => {
    const eyeProduct = product(
      "eye-1",
      "Brow Gel",
      "Aqua, Glycerin, Alcohol Denat., Lanolin Alcohol",
    );
    const warnings = engine.evaluate(
      routine([{ step: "eyes-brows", product: eyeProduct }]),
      ["drying_alcohol", "lanolin"],
    );
    const warning = warnings.find(
      (item) => item.id === "excluded-allergen-drying_alcohol-eye-1",
    );

    expect(warning?.severityLabel).toBe("High Risk");
    expect(warning?.explanation).toContain("alcohol denat.");
    const lanolinWarning = warnings.find(
      (item) => item.id === "excluded-allergen-lanolin-eye-1",
    );
    expect(lanolinWarning?.explanation).toContain("lanolin alcohol");
    expect(lanolinWarning?.sourceUrl).toBe(
      "https://dermnetnz.org/topics/contact-reactions-to-lanolin",
    );
  });

  it("does not compare eyes or lips against complexion bases for pilling", () => {
    const foundation = product(
      "foundation-1",
      "Water Foundation",
      "Aqua, Glycerin, Propanediol, Sodium Hyaluronate",
    );
    const lip = product(
      "lip-1",
      "Silicone Lip Color",
      "Dimethicone, Isododecane, Silica, Tocopherol",
    );
    const eyes = product(
      "eye-1",
      "Silicone Eye Primer",
      "Dimethicone, Silica, Glycerin, Tocopherol",
    );
    const warnings = engine.evaluate(
      routine([
        { step: "foundation", product: foundation },
        { step: "eyes-brows", product: eyes },
        { step: "lips", product: lip },
      ]),
    );

    expect(
      warnings.filter((item) => item.id.startsWith("base-layer-")),
    ).toEqual([]);
  });

  it("checks populated face layers across unassigned slots", () => {
    const waterMoisturizer = product(
      "moisturizer-1",
      "Water Moisturizer",
      "Aqua, Glycerin, Propanediol, Sodium Hyaluronate",
    );
    const siliconeFoundation = product(
      "foundation-1",
      "Silicone Foundation",
      "Dimethicone, Silica, Glycerin, Tocopherol",
    );
    const warnings = engine.evaluate(
      routine([
        { step: "moisturizer", product: waterMoisturizer },
        { step: "spf", product: null },
        { step: "primer", product: null },
        { step: "foundation", product: siliconeFoundation },
      ]),
    );

    expect(
      warnings.some((item) => item.id === "base-layer-moisturizer-foundation"),
    ).toBe(true);
  });

  it("checks primer against concealer when foundation is unassigned", () => {
    const primer = product(
      "primer-1",
      "Silicone Primer",
      "Dimethicone, Silica, Glycerin",
    );
    const concealer = product(
      "concealer-1",
      "Water Concealer",
      "Aqua, Glycerin, Propanediol, Sodium Hyaluronate",
    );
    const warnings = engine.evaluate(
      routine([
        { step: "primer", product: primer },
        { step: "foundation", product: null },
        { step: "concealer", product: concealer },
      ]),
    );

    expect(
      warnings.some((item) => item.id === "base-layer-primer-concealer"),
    ).toBe(true);
  });

  it("skips base pilling warnings when either populated face base is unknown", () => {
    const unknownPrimer = product(
      "primer-1",
      "Unclassified Primer",
      "Glycerin, Silica, Panthenol",
    );
    const waterFoundation = product(
      "foundation-1",
      "Water Foundation",
      "Aqua, Glycerin, Propanediol",
    );
    const warnings = engine.evaluate(
      routine([
        { step: "primer", product: unknownPrimer },
        { step: "foundation", product: waterFoundation },
      ]),
    );

    expect(warnings.some((item) => item.id.startsWith("base-layer-"))).toBe(
      false,
    );
  });

  it("emits an AM SPF warning for photosensitizing actives in any populated step", () => {
    const lipProduct = product(
      "lip-1",
      "Retinol Lip Treatment",
      "Squalane, Tocopherol, Retinol",
    );
    const warnings = engine.evaluate(
      routine([{ step: "lips", product: lipProduct }], "am"),
    );
    const warning = warnings.find(
      (item) => item.id === "morning-actives-without-spf",
    );

    expect(warning?.severityLabel).toBe("Caution");
    expect(warning?.sourceLabel).toContain("DermNet");
    expect(warning?.sourceUrl).toBe(
      "https://dermnetnz.org/topics/topical-retinoids",
    );
  });

  it("does not emit the AM SPF warning if an SPF slot is populated", () => {
    const retinoid = product(
      "serum-1",
      "Retinol Serum",
      "Aqua, Glycerin, Retinol",
    );
    const sunscreen = product(
      "spf-1",
      "Sunscreen",
      "Aqua, Glycerin, Zinc Oxide",
    );
    const warnings = engine.evaluate(
      routine(
        [
          { step: "serum", product: retinoid },
          { step: "spf", product: sunscreen },
        ],
        "am",
      ),
    );

    expect(
      warnings.some((item) => item.id === "morning-actives-without-spf"),
    ).toBe(false);
  });

  it("returns citation and severity-label fields for every emitted warning", () => {
    const retinol = product(
      "retinol-1",
      "Retinol Serum",
      "Aqua, Glycerin, Retinol",
    );
    const acid = product(
      "acid-1",
      "Acid Serum",
      "Aqua, Glycerin, Glycolic Acid",
    );
    const warnings = engine.evaluate(
      routine([
        { step: "serum", product: retinol },
        { step: "toner", product: acid },
      ]),
    );

    expect(warnings.some((item) => item.id === "retinoid-aha_bha")).toBe(true);
    expect(
      warnings.every(
        (item) =>
          item.severityLabel.length > 0 &&
          item.sourceLabel.length > 0 &&
          item.sourceUrl.startsWith("https://"),
      ),
    ).toBe(true);
  });

  it("checks PAO expiration on optional eye and lip slots", () => {
    const lip = product(
      "lip-pao",
      "Opened Lip Tint",
      "Aqua, Glycerin, Parfum",
      {
        openedAt: "2024-12-01",
        paoMonths: 12,
      },
    );
    const eye = product(
      "eye-pao",
      "Opened Brow Gel",
      "Aqua, Glycerin, Panthenol",
      {
        openedAt: "2024-12-01",
        paoMonths: 6,
      },
    );
    const warnings = engine.evaluate(
      routine([
        { step: "eyes-brows", product: eye },
        { step: "lips", product: lip },
      ]),
      [],
      new Date("2026-02-01"),
    );

    expect(warnings.some((item) => item.id === "expired-pao-eye-pao")).toBe(
      true,
    );
    expect(warnings.some((item) => item.id === "expired-pao-lip-pao")).toBe(
      true,
    );
    expect(
      warnings
        .filter((item) => item.id.startsWith("expired-pao-"))
        .every(
          (item) =>
            item.severityLabel === "Caution" &&
            item.sourceUrl.startsWith("https://"),
        ),
    ).toBe(true);
  });

  it("ignores null slots when evaluating routine ordering", () => {
    const lip = product("lip-1", "Lip Color", "Aqua, Glycerin, Tocopherol");
    const eyes = product("eye-1", "Mascara", "Aqua, Glycerin, Panthenol");
    const warnings = engine.evaluate(
      routine([
        { step: "lips", product: lip },
        { step: "foundation", product: null },
        { step: "eyes-brows", product: eyes },
      ]),
    );
    const orderWarning = warnings.find(
      (item) => item.id === "routine-step-order",
    );

    expect(orderWarning?.affectedProductIds).toEqual(["lip-1", "eye-1"]);
  });

  it("accepts Eyes & Brows and Lips before Setting Spray", () => {
    const warnings = engine.evaluate(
      routine([
        { step: "blush-bronzer", product: product("blush", "Blush", "") },
        { step: "eyes-brows", product: product("eyes", "Mascara", "") },
        { step: "lips", product: product("lips", "Lip color", "") },
        {
          step: "setting-spray",
          product: product("spray", "Setting spray", ""),
        },
      ]),
    );

    expect(warnings.some((item) => item.id === "routine-step-order")).toBe(
      false,
    );
  });

  it("uses the user's selected allergen categories", () => {
    const lip = product("lip-1", "Lip Balm", "Squalane, Tocopherol, Lanolin");
    const warnings = engine.evaluate(
      routine([{ step: "lips", product: lip }]),
      ["lanolin"],
    );

    expect(
      warnings.some((item) => item.id === "excluded-allergen-lanolin-lip-1"),
    ).toBe(true);
  });
});
