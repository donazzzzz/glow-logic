# GlowLogic

GlowLogic is a skincare and makeup companion designed to help people organize their products, plan AM/PM routines, and understand potential ingredient, formulation, sensitivity, and shelf-life concerns. It provides informational guidance, not medical advice or diagnosis.

## Project status

The Angular application currently includes a Home dashboard with live catalog, shelf, routine, and ingredient-coverage counts; Supabase email/password sign-in/sign-up with persisted session restoration and guarded routes; an initial INCI parser; a sourced compatibility engine; a catalog with URL-bound search/category/price-tier/makeup-step filters; profile allergen exclusions; a global medical-disclaimer/footer; catalog spotlight products on Trending; and an optional-step routine builder. A production account has been created, and the guarded profile route remained available after refresh. The catalog loads the 234-record seed at runtime. Profile exclusions, shelf items, and routines persist through Supabase; the production migrations and owner-scoped RLS policies are applied.

Catalog filters use the `q`, `category`, and `tier` query parameters, so a filtered catalog can be bookmarked or shared.

See [AGENTS.md](./AGENTS.md) for approved requirements and [DEVLOG.md](./DEVLOG.md) for implementation decisions and verification notes.

The app is deployed at [GlowLogic on Vercel](https://glow-logic.vercel.app) with Supabase email/password authentication. Catalog state is loaded from the local seed, shelf/routine state remains in-memory for signed-out use, and authenticated account data syncs through Supabase. The Vercel project is connected to the `donazzzzz/glow-logic` GitHub repository for automatic deployments.

### Supabase authentication setup

Email/password sign-in, signup, session restoration, sign-out, and the profile route guard are implemented. Local development uses the ignored `src/environments/environment.ts`; production uses `SUPABASE_URL` and `SUPABASE_ANON_KEY` or `SUPABASE_PUBLISHABLE_KEY` from Vercel. Production auth is configured, and the Supabase Site URL is `https://glow-logic.vercel.app` with the production and local URLs in the redirect allowlist. A production account was created, the profile route remained accessible after refresh, and sign-out plus fresh account creation were confirmed. A separate fresh sign-in with existing credentials and the phone confirmation-link flow remain to be checked. Never put a secret or service-role key in browser code.

## Data sources

The supplied seed dataset credits [Open Beauty Facts](https://world.openbeautyfacts.org) (Open Database License, ODbL), the [Makeup API](https://makeup-api.herokuapp.com/api/v1/products.json), and the official brand/manufacturer sources listed on each product. Product `dataSource` records the catalog source; `ingredientsSource` records the INCI-list source, defaulting to `dataSource` when not specified. Source labels use the approved set: Open Beauty Facts (ODbL), Makeup API, Official brand/manufacturer, Skinsort, Incidecoder, and Manually added. The Makeup API catalog was screened against all 134 makeup entries; only Benefit Hoola Matte Bronzer had an exact brand/name/type match, so its catalog source is `Makeup API` and its ingredient source remains `Open Beauty Facts (ODbL)`. No fuzzy or wrong-product matches were re-attributed. All 234 catalog records have an `ingredientsRaw` value. Searches in the [official EU CosIng database](https://ec.europa.eu/growth/tools-databases/cosing/advanced) confirmed `RETINAL`, `3-O-ETHYL ASCORBIC ACID`, `RETINOL`, `RETINYL PALMITATE`, and the Tretinoin (INN) record. A full audit of product INCI entries and aliases remains in progress. CosIng is an information database, not regulatory approval for an ingredient or product.

Thirty-one records previously carried outdated package-verification caveats; they were manually reviewed against INKEEDecoder and use the approved `Incidecoder` source label. The stale caveats and verification flags have been removed.

### Adding Open Beauty Facts ingredient lists

Preview matches without changing the seed with `npm run enrich:inci -- --dry-run --limit=10`. Target a product with `npm run enrich:inci -- --dry-run --only="brand product name"`. Run `npm run enrich:inci` to check all currently blank entries in `supabase/seed/products.json`. The script tries a full and simplified name query, but still requires a strong brand and product-name match; names listing multiple numeric variants are skipped. It makes requests sequentially, records `Open Beauty Facts (ODbL)` as the source, only fills blank ingredient fields, and leaves missing or ambiguous matches unchanged. It can also be given a JSON file path after the command.

The app loads the seed file at runtime, so newly enriched records are available to the INCI parser without a database import.

### Importing the product dataset into Supabase

1. Apply `supabase/migrations/20261203182000_create_products.sql`, then `supabase/migrations/20261224010000_add_ingredients_source.sql` in the Supabase SQL Editor.
2. Set `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` in your local shell. Do not commit the service-role key.
3. Run `npm run seed:products` to upsert `supabase/seed/products.json` by product ID. To validate the data without connecting to Supabase, run `npm run seed:products -- --dry-run`.

The migration allows public read access to catalog records; writes are performed by the one-time importer using the service-role key.

### Applying account-persistence migrations

In the Supabase SQL Editor, apply these migrations in timestamp order:

1. `supabase/migrations/20261223220000_create_user_preferences.sql`
2. `supabase/migrations/20261223230000_create_user_persistence.sql`
3. `supabase/migrations/20261226120000_expand_allergen_categories.sql`

These migrations enable user-owned row-level security for allergen preferences, shelf items, and routines. After applying them, verify refresh persistence and cross-user isolation with separate authenticated accounts.

## Safety and accessibility

Compatibility results are informational and should not replace professional advice. The application is intended to show warning severity with both text and icons and to provide clear, accessible labels.

## Development

This project uses Angular and TypeScript. Run `npm test -- --watch=false` for the configured tests and `npm run build` for a production build. Follow [AGENTS.md](./AGENTS.md) for project conventions and update [DEVLOG.md](./DEVLOG.md) with actual implementation progress.

GitHub Copilot in VS Code has assisted with incremental implementation and testing; Gemini was used for architecture planning and documentation.
