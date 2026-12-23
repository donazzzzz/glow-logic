# GlowLogic project instructions

## Project conventions

- Keep Angular components standalone and follow the feature-folder structure under `src/app`.
- Keep Supabase credentials in the ignored `src/environments/environment.ts`; never commit real secrets.
- Update `DEVLOG.md` as work happens, using honest dates and concise notes about decisions, setbacks, AI assistance, and corrections. Do not invent work or history.
- Distinguish implemented functionality from planned features in documentation; do not describe placeholders as complete.
- Make changes incrementally so the author can review and explain them. Prefer meaningful tests for core behavior over smoke tests alone.
- Keep route-specific behavior in the owning feature and shared UI in `src/app/shared`.

## Approved requirements and implementation checklist

The requirements below are approved project scope and an implementation checklist; some parts are now implemented. Check the current application and DEVLOG before describing any item as complete. Implement the remaining work in focused changes and keep the README and DEVLOG accurate.

### INCI parsing and product data

- Implement a pure, deterministic `InciParserService` in `src/app/core/services/inci-parser.service.ts` to parse `ingredients_raw` at runtime. Split on commas and semicolons, lowercase and trim tokens, and remove concentration notes and parenthetical sub-labels while preserving core INCI names.
- For null/empty input or fewer than three recognizable tokens, return `baseType: 'unknown'`, `actives: []`, and `allergens: []`. Never infer a base from missing or incomplete data.
- Infer a base from the first five ingredients:
  - `water`: the first ingredient is `aqua`, `water`, `eau`, or flower/hydrosol water (for example, `rosa damascena flower water`) and no heavy silicone is in positions 2-3.
  - `silicone`: a silicone is in the top three, or water is absent and a silicone is in the top five. Recognize `dimethicone`, `cyclopentasiloxane`, `cyclohexasiloxane`, `trisiloxane`, `phenyl trimethicone`, and `polysilicone-11`.
  - `oil`: water is absent from the top three and carrier oils, esters, or waxes dominate. Include `caprylic/capric triglyceride`, `squalane`, `helianthus annuus seed oil`, `simmondsia chinensis seed oil`, `isododecane`, and `ricinus communis seed oil`.
  - Otherwise return `unknown`. Do not emit base-pilling warnings when either product has an unknown base.
- Canonical active-family mappings:
  - `retinoid`: `retinol`, `retinal`, `retinaldehyde`, `retinyl palmitate`, `retinyl propionate`, `hydroxypinacolone retinoate`, `adapalene`.
  - `aha_bha`: `glycolic acid`, `lactic acid`, `mandelic acid`, `salicylic acid`, `betaine salicylate`, `gluconolactone`, `lactobionic acid`.
  - `vitamin_c`: `ascorbic acid`, `l-ascorbic acid`, `sodium ascorbyl phosphate`, `magnesium ascorbyl phosphate`, `ascorbyl glucoside`, `ethyl ascorbic acid`, `tetrahexyldecyl ascorbate`.
  - `benzoyl_peroxide`: `benzoyl peroxide`.
  - `copper_peptides`: `copper tripeptide-1`, `bis(tripeptide-1) copper acetate`.
  - `niacinamide`: `niacinamide`.
  - `uv_filter`: `zinc oxide`, `titanium dioxide`, `avobenzone`, `octinoxate`, `octocrylene`, `homosalate`, `ethylhexyl methoxycinnamate`, `bis-ethylhexyloxyphenol methoxyphenyl triazine`.
- Canonical allergen/sensitivity mappings:
  - `fragrance`: `parfum`, `fragrance`, `aroma`, `linalool`, `limonene`, `citronellol`, `geraniol`, `eugenol`, `coumarin`, `hexyl cinnamal`, `benzyl salicylate`.
  - `essential_oils`: `lavandula angustifolia oil`, `melaleuca alternifolia leaf oil`, `citrus limon peel oil`, `mentha piperita oil`, `eucalyptus globulus leaf oil`.
  - `drying_alcohol`: `alcohol denat.`, `sd alcohol 40-b`, `isopropyl alcohol`, `ethanol`. Never classify `cetyl alcohol`, `cetearyl alcohol`, `stearyl alcohol`, or `behenyl alcohol` as drying alcohols.
  - `lanolin`: `lanolin`, `lanolin alcohol`, `acetylated lanolin`.
  - `talc`: `talc`.
- Extend the product model with base type `'water' | 'silicone' | 'oil' | 'unknown'`, raw INCI (`ingredients_raw` in persisted data), and a data source (`data_source` in persisted data). Derive base, active, and allergen tags deterministically from the raw INCI instead of treating pre-tagged values as authoritative.

### Routine builder

- Keep every skincare and makeup slot optional (`product: Product | null`). Makeup steps are ordered Primer (1), Foundation (2), Concealer (3), Powder (4), Blush (5), Bronzer (6), Eyes & Brows (7), Lips (8), and Setting Spray (9). Filter catalog choices by each product's `routineStep` value.
- Enable saving only when the routine name is non-empty and at least one slot is assigned.

### Compatibility engine and evidence

- Implement `CompatibilityEngineService` in `src/app/core/services/compatibility-engine.service.ts` with deterministic rule evaluation, separate from UI components.
- Define `WarningSeverity = 'high' | 'caution' | 'tip'`. Each `CompatibilityWarning` has `id`, `severity`, `severityLabel` (`High Risk`, `Caution`, or `Tip`), `title`, `explanation`, `affectedProductIds: string[]`, `sourceLabel`, and `sourceUrl` in `src/app/core/models/compatibility.model.ts`.
- Every emitted warning must include a verifiable dermatology or cosmetic-science source label and URL. Verify sources for the specific rule; do not invent citations or apply disputed ingredient claims as settled facts.
- Cover these rules:
  - Emit warnings for `retinoid` + `aha_bha`, `retinoid` + `benzoyl_peroxide`, and direct `vitamin_c` + `copper_peptides` combinations.
  - Emit a sourced `Caution` in an AM routine when any populated slot contains `retinoid` or `aha_bha` and the `spf` step is unassigned.
  - Filter unassigned slots before step-order and base-layer checks. Compare adjacent populated `moisturizer`, `spf`, `primer`, `foundation`, and `concealer` slots for water/silicone/oil mismatches, including across empty slots; for example, check moisturizer/SPF to foundation without primer and primer to concealer without foundation. Never include `eyes-brows` or `lips` in base-layer checks, and skip comparisons when either base is `unknown`.
  - Match the user's selected exclusions from `SessionService` against parsed allergen tags. Emit `High Risk` and identify the exact matched INCI ingredient(s).

### Data sources, disclosure, and accessibility

- Use Open Beauty Facts (`https://world.openbeautyfacts.org`) for product data and credit it in the README and application footer under the Open Database License (ODbL).
- Use the Makeup API (`http://makeup-api.herokuapp.com`) for makeup catalog entries and EU CosIng (European Commission Cosmetic Ingredient Inventory) to verify INCI synonyms. Normalize every per-product `dataSource` to one approved label: `Open Beauty Facts (ODbL)`, `Makeup API`, `Official brand/manufacturer`, `Skinsort`, `Incidecoder`, or `Manually added`. Custom products use `User-entered (unverified)`.
- Show a visible, non-dismissible `Not Medical Advice` disclaimer in the global footer (`app.html`), profile (`/profile`), and routine diagnostics (`/routines`).
- Never convey warning severity through color alone. Each compatibility/allergen warning must show an inline SVG icon with `aria-hidden="true"` and an explicit severity label (`High Risk`, `Caution`, or `Tip`).
- Every custom CSS/SVG product swatch must include a visible shade/formula name and base label (`Water-Based`, `Silicone-Based`, `Oil-Based`, or `Unknown Base`), alongside a descriptive `aria-label`.

### Verification and milestones

- Add focused Angular test-runner specs under `src/app/core/services/` for parser and engine behavior. Use real INCI examples and cover water-, silicone-, and oil-base inference; missing/truncated input; retinoid and fragrance synonyms; drying alcohol without false positives for fatty alcohols; sourced active-conflict warnings; makeup base conflicts and unknown-base suppression; and high-risk user allergen exclusions.
- Parser conflict tests must assert that every warning has non-empty `sourceLabel` and `sourceUrl`. Engine tests must verify severity and exact labels.
- Approved milestones: the December 14, 2026 checkpoint is a deployed working skeleton with demo login (`authGuard`), a real-data catalog with URL-bound filters, and a personal shelf. The December 27, 2026 final submission target includes the AM/PM routine builder, full INCI parser and sourced compatibility engine with unit tests, trending products, allergy profile, accessibility requirements, and the checkpoint change request. These are targets, not claims of completion.
- The approved optional features are a safe-alternative suggester and printable/shareable routine summary; do not present them as mandatory or implemented.
