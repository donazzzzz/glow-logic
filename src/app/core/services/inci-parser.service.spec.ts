import { TestBed } from "@angular/core/testing";
import { ActiveFamily, AllergenCategory } from "../models/product.model";
import { InciParserService } from "./inci-parser.service";

const REAL_PRODUCT_INGREDIENTS = {
  moisturizer: {
    source:
      "https://theordinary.com/en-dk/natural-moisturizing-factors-ha-moisturizer-100435.html",
    raw: "Aqua (Water), Caprylic/Capric Triglyceride, Cetyl Alcohol, Propanediol, Stearyl Alcohol, Glycerin, Sodium Hyaluronate, Arginine, Aspartic Acid, Glycine",
  },
  primer: {
    source:
      "https://www.maybelline.com/face-makeup/primer/baby-skin-instant-pore-eraser-primer",
    raw: "Dimethicone, Dimethicone Crosspolymer, Stearyl Heptanoate, Caprylyl Glycol, Silica Silylate, Propylene Glycol, Pentaerythrityl Tetraisostearate, Prunus Cerasus Extract",
  },
  retinolOil: {
    source:
      "https://theordinary.com/en-bb/retinol-02-in-squalane-serum-100439.html",
    raw: "Squalane, Caprylic/Capric Triglyceride, Simmondsia Chinensis (Jojoba) Seed Oil, Retinol, Solanum Lycopersicum (Tomato) Fruit Extract, Rosmarinus Officinalis (Rosemary) Leaf Extract, Hydroxymethoxyphenyl Decanone, BHT",
  },
} as const;

describe("InciParserService", () => {
  let parser: InciParserService;

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [InciParserService] });
    parser = TestBed.inject(InciParserService);
  });

  it("infers a water base from a water-first moisturizer ingredient list", () => {
    const result = parser.parse(REAL_PRODUCT_INGREDIENTS.moisturizer.raw);

    expect(result.baseType).toBe("water");
    expect(result.normalizedIngredients[0]).toBe("aqua");
  });

  it("recognizes flower water as the first ingredient", () => {
    const result = parser.parse(
      "Rosa Damascena Flower Water, Glycerin, Propanediol, Sodium Hyaluronate",
    );

    expect(result.baseType).toBe("water");
  });

  it("recognizes the specified water names and hydrosols", () => {
    for (const water of ["Water", "Eau", "Lavender Hydrosol"]) {
      expect(parser.parse(`${water}, Glycerin, Propanediol`).baseType).toBe(
        "water",
      );
    }
  });

  it("infers a silicone base from a silicone-heavy primer list", () => {
    const result = parser.parse(REAL_PRODUCT_INGREDIENTS.primer.raw);

    expect(result.baseType).toBe("silicone");
  });

  it("classifies silicone in positions two or three ahead of a water-first base", () => {
    for (const ingredients of [
      "Aqua, Dimethicone, Glycerin, Propanediol",
      "Aqua, Glycerin, Cyclopentasiloxane, Propanediol",
    ]) {
      expect(parser.parse(ingredients).baseType).toBe("silicone");
    }
  });

  it("recognizes silicones through the fifth ingredient when water is absent", () => {
    const result = parser.parse(
      "Glycerin, Propanediol, Silica, Butylene Glycol, Cyclohexasiloxane",
    );

    expect(result.baseType).toBe("silicone");
  });

  it("recognizes every explicitly listed silicone family name", () => {
    const silicones = [
      "Dimethicone",
      "Cyclopentasiloxane",
      "Cyclohexasiloxane",
      "Trisiloxane",
      "Phenyl Trimethicone",
      "Polysilicone-11",
    ];

    for (const silicone of silicones) {
      expect(
        parser.parse(`Glycerin, ${silicone}, Propanediol`).baseType,
        silicone,
      ).toBe("silicone");
    }
  });

  it("infers an oil base from an anhydrous oil-serum list", () => {
    const result = parser.parse(REAL_PRODUCT_INGREDIENTS.retinolOil.raw);

    expect(result.baseType).toBe("oil");
    expect(result.actives).toContain("retinoid");
  });

  it("recognizes every explicitly listed carrier oil name", () => {
    const oils = [
      "Caprylic/Capric Triglyceride",
      "Squalane",
      "Helianthus Annuus Seed Oil",
      "Simmondsia Chinensis Seed Oil",
      "Isododecane",
      "Ricinus Communis Seed Oil",
    ];

    for (const oil of oils) {
      expect(parser.parse(`${oil}, Tocopherol, Glycerin`).baseType, oil).toBe(
        "oil",
      );
    }
  });

  it("recognizes its supported oil-ester names", () => {
    const esters = [
      "C12-15 Alkyl Benzoate",
      "Coco-Caprylate/Caprate",
      "Ethylhexyl Palmitate",
      "Isoamyl Laurate",
      "Isopropyl Myristate",
      "Isopropyl Palmitate",
    ];

    for (const ester of esters) {
      expect(
        parser.parse(`${ester}, Tocopherol, Glycerin`).baseType,
        ester,
      ).toBe("oil");
    }
  });

  it("keeps source URLs beside the real product INCI fixtures", () => {
    expect(REAL_PRODUCT_INGREDIENTS.moisturizer.source).toMatch(/^https:\/\//);
    expect(REAL_PRODUCT_INGREDIENTS.primer.source).toMatch(/^https:\/\//);
    expect(REAL_PRODUCT_INGREDIENTS.retinolOil.source).toMatch(/^https:\/\//);
  });

  it("uses the top five ingredients and does not infer a base from a later silicone", () => {
    const result = parser.parse(
      "Glycerin, Propanediol, Butylene Glycol, Sodium Hyaluronate, Panthenol, Dimethicone",
    );

    expect(result.baseType).toBe("unknown");
  });

  it("does not classify sodium hyaluronate as an oil because its name ends in -ate", () => {
    const result = parser.parse(
      "Sodium Hyaluronate, Glycerin, Propanediol, Butylene Glycol, Panthenol",
    );

    expect(result.baseType).toBe("unknown");
  });

  it("returns unknown with no tags for empty, null, or incomplete input", () => {
    for (const raw of [
      "",
      "   ",
      null,
      undefined,
      "Aqua, Glycerin",
      "123, ???, 5%",
    ]) {
      const result = parser.parse(raw);

      expect(result.baseType).toBe("unknown");
      expect(result.actives).toEqual([]);
      expect(result.allergens).toEqual([]);
    }

    expect(parser.parse("Aqua, Glycerin").normalizedIngredients).toEqual([
      "aqua",
      "glycerin",
    ]);
  });

  it("normalizes concentration notes and maps active and allergen ingredients", () => {
    const result = parser.parse(
      "Aqua (Water); Glycerin, Retinyl Palmitate 0.5%, Niacinamide(Vitamin B3), Parfum, Linalool, Alcohol Denat., Cetearyl Alcohol",
    );

    expect(result.normalizedIngredients).toContain("retinyl palmitate");
    expect(result.normalizedIngredients).toContain("niacinamide");
    expect(result.normalizedIngredients).not.toContain(
      "niacinamide vitamin b3",
    );
    expect(result.actives).toContain("retinoid");
    expect(result.allergens).toEqual(["fragrance", "drying_alcohol"]);
    expect(result.allergenIngredients.fragrance).toEqual([
      "parfum",
      "linalool",
    ]);
    expect(result.allergenIngredients.drying_alcohol).toEqual([
      "alcohol denat.",
    ]);
  });

  it("does not classify fatty alcohols as drying alcohols", () => {
    const result = parser.parse(
      "Aqua, Glycerin, Cetyl Alcohol, Cetearyl Alcohol, Stearyl Alcohol, Behenyl Alcohol",
    );

    expect(result.allergens).not.toContain("drying_alcohol");
  });

  it("maps every specified active synonym to its canonical family", () => {
    const cases: ReadonlyArray<readonly [ActiveFamily, readonly string[]]> = [
      [
        "retinoid",
        [
          "retinol",
          "retinal",
          "retinaldehyde",
          "retinyl palmitate",
          "retinyl propionate",
          "hydroxypinacolone retinoate",
          "adapalene",
          "tretinoin",
        ],
      ],
      [
        "aha_bha",
        [
          "glycolic acid",
          "lactic acid",
          "mandelic acid",
          "salicylic acid",
          "betaine salicylate",
          "gluconolactone",
          "lactobionic acid",
        ],
      ],
      [
        "vitamin_c",
        [
          "ascorbic acid",
          "l-ascorbic acid",
          "sodium ascorbyl phosphate",
          "magnesium ascorbyl phosphate",
          "ascorbyl glucoside",
          "ethyl ascorbic acid",
          "3-o-ethyl ascorbic acid",
          "tetrahexyldecyl ascorbate",
        ],
      ],
      ["benzoyl_peroxide", ["benzoyl peroxide"]],
      [
        "copper_peptides",
        ["copper tripeptide-1", "bis(tripeptide-1) copper acetate"],
      ],
      ["niacinamide", ["niacinamide"]],
      [
        "uv_filter",
        [
          "zinc oxide",
          "titanium dioxide",
          "avobenzone",
          "octinoxate",
          "octocrylene",
          "homosalate",
          "ethylhexyl methoxycinnamate",
          "bis-ethylhexyloxyphenol methoxyphenyl triazine",
        ],
      ],
    ];

    for (const [family, synonyms] of cases) {
      for (const synonym of synonyms) {
        const result = parser.parse(`Aqua, Glycerin, Panthenol, ${synonym}`);

        expect(result.actives, synonym).toContain(family);
        expect(result.activeIngredients[family], synonym).toContain(synonym);
      }
    }
  });

  it("maps every specified allergen synonym to its canonical category", () => {
    const cases: ReadonlyArray<readonly [AllergenCategory, readonly string[]]> =
      [
        [
          "fragrance",
          [
            "parfum",
            "fragrance",
            "aroma",
            "linalool",
            "limonene",
            "citronellol",
            "geraniol",
            "eugenol",
            "coumarin",
            "hexyl cinnamal",
            "benzyl salicylate",
          ],
        ],
        [
          "essential_oils",
          [
            "lavandula angustifolia oil",
            "melaleuca alternifolia leaf oil",
            "citrus limon peel oil",
            "mentha piperita oil",
            "eucalyptus globulus leaf oil",
          ],
        ],
        [
          "drying_alcohol",
          ["alcohol denat.", "sd alcohol 40-b", "isopropyl alcohol", "ethanol"],
        ],
        ["lanolin", ["lanolin", "lanolin alcohol", "acetylated lanolin"]],
        ["talc", ["talc"]],
      ];

    for (const [category, synonyms] of cases) {
      for (const synonym of synonyms) {
        const result = parser.parse(`Aqua, Glycerin, Panthenol, ${synonym}`);

        expect(result.allergens, synonym).toContain(category);
        expect(result.allergenIngredients[category], synonym).toContain(
          synonym,
        );
      }
    }
  });
});
