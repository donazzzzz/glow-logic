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
          "retinoic acid",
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

  it("recognizes water labels that combine synonyms", () => {
    for (const water of [
      "Aqua/Water",
      "Water/Aqua/Eau",
      "Water\u200b/Aqua\u200b/Eau (Aqua)",
      "Aqua / Water / Eau",
      "Aqua (Water/Eau)",
      "Purified Water",
      "Avene Thermal Spring Water (Avene Aqua)",
      "Aloe Barbadensis Leaf Water",
      "Houttuynia Cordata Flower/Leaf/Stem Water",
    ]) {
      expect(
        parser.parse(`${water}, Glycerin, Panthenol`).baseType,
        water,
      ).toBe("water");
    }
  });

  it("keeps the silicone rule for combined water labels", () => {
    expect(
      parser.parse("Aqua/Water, Dimethicone, Glycerin, Isododecane").baseType,
    ).toBe("silicone");
  });

  it("infers the base after actives that are listed first", () => {
    expect(
      parser.parse("Zinc Oxide, Aqua/Water, C12-15 Alkyl Benzoate, Glycerin")
        .baseType,
    ).toBe("water");
    expect(
      parser.parse(
        "Avobenzone, Homosalate, Octisalate, Octocrylene, Isododecane, Dimethicone Crosspolymer",
      ).baseType,
    ).toBe("silicone");
    expect(parser.parse("Retinol, Niacinamide, Glycolic Acid").baseType).toBe(
      "unknown",
    );
  });

  it("recognizes balms and lip products made of oils, waxes and esters", () => {
    for (const ingredients of [
      "Prunus Amygdalus Dulcis (Sweet Almond) Oil, Cetearyl Alcohol, Candelilla Cera",
      "Hydrogenated Polyisobutene, Hydrogenated Poly(C6-14 Olefin), Octyldodecanol",
      "Diisostearyl Malate, Tridecyl Trimellitate, Polyisobutene, Silica",
    ]) {
      expect(parser.parse(ingredients).baseType, ingredients).toBe("oil");
    }
  });

  it("reads a single pure oil as oil-based but keeps other short lists unknown", () => {
    for (const ingredients of [
      "Cocos Nucifera (Coconut) Oil",
      "Rosa Canina Seed Oil",
    ]) {
      expect(parser.parse(ingredients).baseType, ingredients).toBe("oil");
    }
    for (const ingredients of [
      "Aqua",
      "Dimethicone",
      "Lavandula Angustifolia Oil",
      "Squalane, Glycerin",
    ]) {
      expect(parser.parse(ingredients).baseType, ingredients).toBe("unknown");
    }
  });

  it("does not call pressed powders or emulsifiers oil-based", () => {
    for (const ingredients of [
      "Mica, Zea Mays Starch, Octyldodecanol, Octyldodecyl Stearoyl Stearate, Cetearyl Ethylhexanoate",
      "PEG-40 Hydrogenated Castor Oil, Glycerin, Panthenol",
      "Silicon Dioxide, Glycerin, Panthenol",
    ]) {
      expect(parser.parse(ingredients).baseType, ingredients).toBe("unknown");
    }
  });

  it("does not split commas inside chemical names, percentages or brackets", () => {
    expect(
      parser.parse(
        "Aqua, 1,2-Hexanediol, Niacinamide 0,5%, Iron Oxides (CI 77491, CI 77492, CI 77499), Poly(C6-14 Olefin)",
      ).normalizedIngredients,
    ).toEqual([
      "aqua",
      "1,2-hexanediol",
      "niacinamide",
      "iron oxides",
      "poly(c6-14 olefin)",
    ]);
  });

  it("matches sensitivities inside combined and bracketed labels", () => {
    const result = parser.parse(
      "Aqua/Water, Parfum/Fragrance, Aroma / Flavor, Scent Blend (Linalool, Citral), Alcohol, Benzyl Alcohol",
    );

    expect(result.allergenIngredients.fragrance).toEqual([
      "parfum/fragrance",
      "aroma",
      "linalool",
      "citral",
    ]);
    expect(result.allergenIngredients.drying_alcohol).toEqual(["alcohol"]);
  });

  it("separates essential oils from carrier oils", () => {
    const result = parser.parse(
      "Rosa Canina Seed Oil, Rosa Damascena Flower Oil, Lavandula Oil/Extract, Citrus Aurantium Dulcis (Orange) Peel Oil, Citrus Aurantium Dulcis Peel Wax, Lavandula Angustifolia Flower Extract",
    );

    expect(result.allergenIngredients.essential_oils).toEqual([
      "rosa damascena flower oil",
      "lavandula oil/extract",
      "citrus aurantium dulcis peel oil",
    ]);
  });

  it("does not tag a copolymer as the acids in its name", () => {
    expect(
      parser.parse("Aqua, Glycerin, Lactic Acid/Glycolic Acid Copolymer")
        .actives,
    ).toEqual([]);
  });

  it("tells UV filters from the same minerals used as pigments", () => {
    expect(
      parser.parse("Aqua, Glycerin, Titanium Dioxide (Nano)").actives,
    ).toEqual(["uv_filter"]);
    expect(
      parser.parse("Aqua, Glycerin, Butyl Methoxydibenzoylmethane").actives,
    ).toEqual(["uv_filter"]);
    for (const pigment of [
      "CI 77891 (Titanium Dioxide)",
      "CI 77891 / Titanium Dioxide",
      "Titanium Dioxide (CI 77891)",
    ]) {
      expect(parser.parse(`Mica, Talc, ${pigment}`).actives, pigment).toEqual(
        [],
      );
    }
  });

  it("maps the added sensitivity groups and leaves look-alikes out", () => {
    const cases: ReadonlyArray<
      readonly [AllergenCategory, readonly string[], readonly string[]]
    > = [
      [
        "parabens",
        ["Methylparaben", "Sodium Propylparaben", "Methyl Hydroxybenzoate"],
        ["Diethylamino Hydroxybenzoyl Hexyl Benzoate", "Sodium Benzoate"],
      ],
      [
        "sulfates",
        [
          "Sodium Lauryl Sulfate",
          "Sodium Laureth-12 Sulfate",
          "Sodium Coco-Sulfate",
          "Ammonium Lauryl Sulphate",
        ],
        [
          "Magnesium Sulfate",
          "Behentrimonium Methosulfate",
          "Sodium Lauryl Sulfoacetate",
          "Disodium Laureth Sulfosuccinate",
        ],
      ],
      [
        "bee_products",
        [
          "Propolis Extract",
          "Honey",
          "Mel",
          "Royal Jelly Extract",
          "Cera Alba / Beeswax",
          "Beeswax (Cera Alba)",
          "PEG-8 Beeswax",
        ],
        [
          "Synthetic Beeswax",
          "Lonicera Japonica (Honeysuckle) Flower Extract",
          "Melissa Officinalis Leaf Extract",
        ],
      ],
      [
        "dyes",
        [
          "CI 15850 (Red 7 Lake)",
          "CI15850:1",
          "Yellow 5 Lake (CI 19140)",
          "FD&C Blue No. 1",
          "CI 75470 / Carmine",
        ],
        [
          "Iron Oxides (CI 77491, CI 77492, CI 77499)",
          "Black 2 (CI 77266)",
          "Titanium Dioxide (CI 77891)",
          "Camellia Sinensis (Green Tea) Leaf Extract",
        ],
      ],
      [
        "metals",
        [
          "Gold",
          "CI 77288 / Chromium Oxide Greens",
          "Cobalt Chloride",
          "Copper Gluconate",
          "Bis(Tripeptide-1) Copper Acetate",
        ],
        ["Zinc Oxide", "Tin Oxide", "CI 77891"],
      ],
      [
        "propylene_glycol",
        ["Propylene Glycol"],
        ["Dipropylene Glycol", "Propanediol", "Propylene Glycol Dicaprate"],
      ],
    ];

    for (const [category, matching, others] of cases) {
      for (const ingredient of matching) {
        expect(
          parser.parse(`Aqua, Glycerin, ${ingredient}`).allergens,
          ingredient,
        ).toContain(category);
      }
      for (const ingredient of others) {
        expect(
          parser.parse(`Aqua, Glycerin, ${ingredient}`).allergens,
          ingredient,
        ).not.toContain(category);
      }
    }
  });

  it("flags the fragrance allergens added by EU Regulation 2023/1545", () => {
    const result = parser.parse(
      "Aqua, Glycerin, Menthol, Linalyl Acetate, Pinene, Terpineol, Vanillin, Jasminum Officinale Oil, Santalum Album Oil, Pogostemon Cablin Oil, Rosa Centifolia Flower Oil",
    );

    expect(result.allergenIngredients.fragrance).toEqual([
      "menthol",
      "linalyl acetate",
      "pinene",
      "terpineol",
      "vanillin",
    ]);
    expect(result.allergenIngredients.essential_oils).toHaveLength(4);
  });

  it("does not flag benzyl alcohol or rose fruit and seed oils as scented", () => {
    const result = parser.parse(
      "Aqua, Glycerin, Benzyl Alcohol, Rosa Canina Fruit Oil, Rosa Moschata Seed Oil",
    );

    expect(result.allergens).toEqual([]);
  });

  it("recognizes silicone resins but not the look-alikes", () => {
    const base = (name: string) =>
      parser.parse(`Glycerin, ${name}, Propanediol`).baseType;

    for (const silicone of [
      "Trimethylsiloxysilicate",
      "Polymethylsilsesquioxane",
      "Dimethiconol Stearate",
      "Polysilicone-2",
    ]) {
      expect(base(silicone), silicone).toBe("silicone");
    }
    // A pigment coating, treated silica and a UV filter.
    for (const other of [
      "Triethoxycaprylylsilane",
      "Silica Silylate",
      "Polysilicone-15",
    ]) {
      expect(base(other), other).toBe("unknown");
    }
  });

  it("recognizes the oils, esters and waxes missing from catalog products", () => {
    // The first five ingredients of the Golden Rose Lip Liner Pencil.
    expect(
      parser.parse(
        "Stearic Acid, Hydrogenated Vegetable Oil, Cetyl Palmitate, Hydrogenated Castor Oil, Hydrogenated Coco-Glycerides",
      ).baseType,
    ).toBe("oil");

    for (const oil of [
      "Dicaprylyl Carbonate",
      "Jojoba Esters",
      "Tribehenin",
      "Undecane",
      "Ozokerite",
      "Hydrogenated Poly (C6-14 Olefin)",
      "Hydrogenated Vegetable Oil/Huile Végétale Hydrogénée",
      "Candelilla Cera/Euphorbia Cerifera (Candelilla) Wax/Cire De Candelilla",
    ]) {
      expect(parser.parse(`${oil}, Tocopherol, Mica`).baseType, oil).toBe(
        "oil",
      );
    }
    for (const other of ["Cetearyl Alcohol", "Glyceryl Stearate"]) {
      expect(parser.parse(`${other}, Tocopherol, Mica`).baseType, other).toBe(
        "unknown",
      );
    }
  });

  it("recognizes further CosIng UV filters and dimethiconol", () => {
    for (const filter of [
      "Terephthalylidene Dicamphor Sulfonic Acid",
      "Methylene Bis-Benzotriazolyl Tetramethylbutylphenol",
      "Methoxypropylamino Cyclohexenylidene Ethoxyethylcyanoacetate",
      "Benzophenone-4",
    ]) {
      expect(
        parser.parse(`Aqua, Glycerin, Propanediol, ${filter}`).actives,
        filter,
      ).toEqual(["uv_filter"]);
    }
    expect(parser.parse("Aqua, Dimethiconol, Glycerin").baseType).toBe(
      "silicone",
    );
  });
});
