# GlowLogic

GlowLogic is a skincare and makeup companion designed to help people organize their products, plan AM/PM routines, and understand potential ingredient, formulation, sensitivity, and shelf-life concerns. It provides informational guidance, not medical advice or diagnosis.

## Project status

The Angular application currently includes:

- **Accounts:** Supabase email/password sign-in and sign-up with a display name, restored sessions, and a guarded profile page that opens after signing in.
- **Catalog:** 234 products loaded from the seed file, with search and filters stored in the URL, and a base label (water, silicone, oil, or unknown) on each product. Products can be filtered by base, and products with ingredients the user avoids are marked and can be hidden.
- **Shelf:** saved products with notes, an editable opened date, and a use-by date. A product counts as opened on the day it is added until the date is changed.
- **Routines:** an AM/PM builder with optional skincare and makeup steps and custom products. Saved routines can be edited and deleted. When another product would solve a warning, up to three from the catalog are suggested and can be swapped in. A saved routine can be printed, or saved as a PDF, as a checklist.
- **Ingredient checks:** an INCI parser and a compatibility engine with sourced warnings for active combinations, missing morning SPF, base layering, avoided ingredients, and products past their period after opening.
- **Profile:** 11 ingredient groups to avoid, checked in the catalog, on Trending, on the shelf, and in routines.
- **Home:** a short guide to how the app works, collection counts, the full shelf and saved routines, up to three products with the closest use-by dates, and ingredient coverage. On screens wider than 900 px it also shows the Trending products.
- **Trending:** one popular catalog product for each routine step, chosen in December 2026 from public sales estimates and from brand and Sephora figures. It is a fixed list, not live popularity data.
- **Night mode:** a button in the top bar. The app starts in light mode and remembers the choice in the browser. Printed routines always stay light.

Exclusions, shelf items, and routines are stored per account in Supabase with owner-scoped row-level security. Failed loads and saves are reported, and loads can be tried again.

Catalog filters use the `q`, `category`, `tier`, `base`, `allergySafe`, `skincareStep`, and `makeupStep` query parameters, so a filtered catalog can be bookmarked or shared.

See [AGENTS.md](./AGENTS.md) for approved requirements and [DEVLOG.md](./DEVLOG.md) for implementation decisions and verification notes.

The app is deployed at [GlowLogic on Vercel](https://glow-logic.vercel.app) with Supabase email/password authentication. Catalog state is loaded from the local seed, shelf and routine state is only kept in memory for signed-out use (it is cleared by a refresh or by signing in, and the app says so), and authenticated account data syncs through Supabase. The Vercel project is connected to the `donazzzzz/glow-logic` GitHub repository for automatic deployments.

### Supabase authentication setup

Local development uses the ignored `src/environments/environment.ts`. To create it, copy `src/environments/environment.example.ts` and fill in the project URL and anon key. Without it the app still runs, but signing in is turned off. Production uses `SUPABASE_URL` and `SUPABASE_ANON_KEY` or `SUPABASE_PUBLISHABLE_KEY` from Vercel. Never put a secret or service-role key in browser code.

## Data sources

The catalog has 234 products in `supabase/seed/products.json`. Each one is labelled there with the source of its ingredient list:

| Ingredient source | Products |
| --- | --- |
| [INKEEDecoder](https://inkeedecoder.com) (formerly Incidecoder) | 165 |
| [Open Beauty Facts](https://world.openbeautyfacts.org) (Open Database License, ODbL) | 35 |
| Official brand/manufacturer | 18 |
| Manually added | 15 |
| [Skinsort](https://skinsort.com) | 1 |

INKEEDecoder is the new name of Incidecoder. The product data still uses the old name, and the old `incidecoder.com` links redirect to the new site.

**All 234 ingredient lists were checked in December 2026.** 229 match the product's page by at least 80%, 153 of them completely. The other 5 are a single-ingredient oil and 4 lists from earlier notes. A site is credited only if the same product is there and at least 80% of the ingredients match. `Manually added` products name the real source in their source note, except for one single-ingredient oil. The result for each product, with a link for all except 5, is in [source-check.csv](./supabase/seed/source-check.csv).

In the seed file, `dataSource` is the source of the product and `ingredientsSource` is the source of its ingredient list, when the two are different. That is only the case for Benefit Hoola Matte Bronzer, which comes from the [Makeup API](https://makeup-api.herokuapp.com/api/v1/products.json).

Ingredient names were checked against the [EU CosIng database](https://ec.europa.eu/growth/tools-databases/cosing/advanced) in December 2026. Of 1,327 different names, 1,218 are exact matches. The rest are mostly combined labels (`Aqua/Water`), pigments, and common or US names, and a few could not be confirmed. Fragrance allergens follow Annex III as amended by [Regulation (EU) 2023/1545](https://eur-lex.europa.eu/eli/reg/2023/1545/oj), except benzyl alcohol, which is mainly used as a preservative. A CosIng entry does not mean that an ingredient is approved.

### Adding Open Beauty Facts ingredient lists

`npm run enrich:inci` looks up products with an empty ingredient list and fills in only strong brand and name matches. All 234 products have a list now, so it only matters for products added later. Preview it with `npm run enrich:inci -- --dry-run --limit=10`, or limit it to one product with `npm run enrich:inci -- --dry-run --only="brand product name"`.

### Importing the product dataset into Supabase

This is optional. The app reads the catalog from the seed file, not from Supabase.

1. Apply `supabase/migrations/20261203182000_create_products.sql`, then `supabase/migrations/20261224010000_add_ingredients_source.sql` in the Supabase SQL Editor.
2. Set `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` in your local shell. Do not commit the service-role key.
3. Run `npm run seed:products` to upsert `supabase/seed/products.json` by product ID. To validate the data without connecting to Supabase, run `npm run seed:products -- --dry-run`.

### Applying account-persistence migrations

In the Supabase SQL Editor, apply these migrations in timestamp order:

1. `supabase/migrations/20261223220000_create_user_preferences.sql`
2. `supabase/migrations/20261223230000_create_user_persistence.sql`
3. `supabase/migrations/20261226120000_expand_allergen_categories.sql`

These migrations enable user-owned row-level security for allergen preferences, shelf items, and routines.

## Safety and accessibility

Compatibility results are informational and should not replace professional advice. Every warning shows its severity as text with an icon, not only by color, and links to its source.

## Development

This project uses Angular and TypeScript. Run `npm install` and `npm start` to open it at `http://localhost:4200`, `npm test -- --watch=false` for the tests, and `npm run build` for a production build. Follow [AGENTS.md](./AGENTS.md) for project conventions and update [DEVLOG.md](./DEVLOG.md) with actual implementation progress.

## AI usage disclosure

AI tools wrote a large part of the code in this project. I built the Supabase sign-in, chose the features and design, gave the tools their tasks, tried out the results, and asked for changes.

| Tool | Used for |
| --- | --- |
| GitHub Copilot (VS Code) | **Scaffolding:** Angular setup, environment files, and Vercel deployment. **Features:** first versions of the ingredient parser, routine builder, compatibility warnings, catalog filters, demo login, shelf, and product loading, and later saving shelf items and routines to Supabase. **Data:** product import and Open Beauty Facts scripts, and database migrations. **Tests and documentation** for this work. |
| Gemini | **Planning:** architecture and documentation. **Data:** first draft of the Open Beauty Facts script, which Copilot then adapted. |
| Claude | **Data:** collected most of the ingredient lists, which were later checked against their sources. |
| Claude Code | **Debugging:** failed saves and loads, ingredient lists read incorrectly or not recognized, and tests that did not run on a fresh copy. **Features:** the base and avoided-ingredient filters, editing and deleting routines, more ingredient groups to avoid, shelf warnings, use-by dates, account names, suggested alternatives, printing, the newer Home sections, and night mode. **Styling:** page design, phone layout, and accessibility fixes. **Refactoring:** templates in separate HTML files, a routine page split into smaller components, and the parser and compatibility engine split by rule type. **Data:** checking ingredient names against EU CosIng, checking where each ingredient list came from, replacing the ones that did not match, and choosing the Trending products. **Tests** for this work. |

The agents were directed with [AGENTS.md](./AGENTS.md), the project instruction file with the conventions and approved requirements. It is committed with the code. A short summary of the AI usage is also at the end of [DEVLOG.md](./DEVLOG.md).
