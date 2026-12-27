# GlowLogic

GlowLogic is a skincare and makeup companion designed to help people organize their products, plan AM/PM routines, and understand potential ingredient, formulation, sensitivity, and shelf-life concerns. It provides informational guidance, not medical advice or diagnosis.

## Project status

The Angular application currently includes:

- **Accounts:** Supabase email/password sign-in and sign-up with a display name, restored sessions, and a guarded profile page that opens after signing in.
- **Catalog:** 234 products loaded from the seed file, with search and filters stored in the URL, and a base label (water, silicone, oil, or unknown) on each product. Products can be filtered by base, and products with ingredients the user avoids are marked and can be hidden.
- **Shelf:** saved products with notes, an editable opened date, and a use-by date. A product counts as opened on the day it is added until the date is changed.
- **Routines:** an AM/PM builder with optional skincare and makeup steps and custom products. Saved routines can be edited and deleted. When a warning comes up, up to three catalog products that would avoid it are suggested and can be swapped in. A saved routine can be printed, or saved as a PDF, as a checklist.
- **Ingredient checks:** an INCI parser and a compatibility engine with sourced warnings for active combinations, missing morning SPF, base layering, avoided ingredients, and products past their period after opening.
- **Profile:** 11 ingredient groups to avoid, checked in the catalog, on Trending, on the shelf, and in routines. The skin type setting from the proposal was dropped because no ingredient check would use it.
- **Home and Trending:** Home shows collection counts and ingredient coverage. Trending shows one popular catalog product for each routine step, picked by hand from public sales estimates and brand claims in December 2026. It is not live popularity data.

Exclusions, shelf items, and routines are stored per account in Supabase with owner-scoped row-level security. Failed loads and saves are reported, and loads can be tried again.

Catalog filters use the `q`, `category`, `tier`, `base`, `allergySafe`, `skincareStep`, and `makeupStep` query parameters, so a filtered catalog can be bookmarked or shared.

See [AGENTS.md](./AGENTS.md) for approved requirements and [DEVLOG.md](./DEVLOG.md) for implementation decisions and verification notes.

The app is deployed at [GlowLogic on Vercel](https://glow-logic.vercel.app) with Supabase email/password authentication. Catalog state is loaded from the local seed, shelf/routine state remains in-memory for signed-out use, and authenticated account data syncs through Supabase. The Vercel project is connected to the `donazzzzz/glow-logic` GitHub repository for automatic deployments.

### Supabase authentication setup

Email/password sign-in, signup, session restoration, sign-out, and the profile route guard are implemented. Local development uses the ignored `src/environments/environment.ts`; production uses `SUPABASE_URL` and `SUPABASE_ANON_KEY` or `SUPABASE_PUBLISHABLE_KEY` from Vercel. Production auth is configured, and the Supabase Site URL is `https://glow-logic.vercel.app` with the production and local URLs in the redirect allowlist. A production account was created, the profile route remained accessible after refresh, and sign-out plus fresh account creation were confirmed. The confirmation link was also confirmed to work on a phone. A separate fresh sign-in with existing credentials remains to be checked. Never put a secret or service-role key in browser code.

## Data sources

The supplied seed dataset credits [Open Beauty Facts](https://world.openbeautyfacts.org) (Open Database License, ODbL), [Incidecoder](https://incidecoder.com), the [Makeup API](https://makeup-api.herokuapp.com/api/v1/products.json), and the official brand/manufacturer sources listed on each product. Product `dataSource` records the catalog source; `ingredientsSource` records the INCI-list source, defaulting to `dataSource` when not specified. Source labels use the approved set: Open Beauty Facts (ODbL), Makeup API, Official brand/manufacturer, Skinsort, Incidecoder, and Manually added. The Makeup API catalog was screened against all 134 makeup entries; only Benefit Hoola Matte Bronzer had an exact brand/name/type match, so its catalog source is `Makeup API`; its ingredient list matches Incidecoder, so that is its ingredients source. No fuzzy or wrong-product matches were re-attributed. All 234 catalog records have an `ingredientsRaw` value. All 1,316 different ingredient names in the seed, plus the names used by the parser, were searched in the [official EU CosIng database](https://ec.europa.eu/growth/tools-databases/cosing/advanced) on 26 December 2026; 1,209 are exact CosIng names. The rest are mostly combined labels (`Aqua/Water`), pigments written with a number and a name, or common and US names, with a few entries that remain unconfirmed. The lists changed on 27 December (see below) added 38 names that have not been searched yet. Fragrance allergens follow Annex III as amended by [Regulation (EU) 2023/1545](https://eur-lex.europa.eu/eli/reg/2023/1545/oj), except benzyl alcohol, which is mainly used as a preservative. CosIng is an information database, not regulatory approval for an ingredient or product.

The source labels were checked again on 27 December 2026, because many products labelled `Open Beauty Facts (ODbL)` could not be found there. Every ingredient list was compared with the full Open Beauty Facts data export and with the matching Incidecoder pages. Lists that matched neither were checked against the brand's own site, Skinsort and a few retailers, except where a site blocks automated requests. A product credits a site only if the same product is there and at least 80% of the ingredients match.

| Ingredient source | Products |
| --- | --- |
| Incidecoder | 160 |
| Open Beauty Facts (ODbL) | 35 |
| Manually added | 20 |
| Official brand/manufacturer | 18 |
| Skinsort | 1 |

For 20 products the page was found but its list was different from ours or longer, so those lists were replaced with the one on the page. Three products were renamed because their list belonged to a different product or version: NARS Natural Matte Longwear Foundation, Armani Luminous Silk Natural Glow Blurring Foundation and A-Ret Tretinoin Gel 0.05%. Garnier Skin Naturals Hyaluronic Aloe Toner and KIKO Matte Diaries Sketch & Define Matte Lip Pencil had the wrong name, and Catrice Cheek Lover Marbled Blush replaces the discontinued Oil-Infused one. Malena Lip Liner Pencil was swapped for Catrice Plumping Lip Liner because no source for its list could be found.

The 20 `Manually added` lists are:

- 19 with their real source in the product's source note. Five of these were looked up and added by hand (Garnier toner, Catrice blush and lip liner, KIKO lip gloss and lip pencil); the others come from another site or a combination of sites.
- 1 single-ingredient coconut oil.

The source note of each of these products says so, apart from the coconut oil.

The result for each product, with the match percentage and a link to the closest page found, is in [supabase/seed/source-check.csv](./supabase/seed/source-check.csv).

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

## AI usage disclosure

AI tools wrote a large part of the code in this project. I chose the features and design, gave the tools their tasks, tried out the results, and asked for changes.

| Tool | Used for |
| --- | --- |
| GitHub Copilot (VS Code) | **Scaffolding:** Angular setup, environment files, and Vercel deployment. **Features:** first versions of the ingredient parser, routine builder, compatibility warnings, catalog filters, demo login, shelf, and product loading, and later saving shelf items and routines to Supabase. **Data:** product import and Open Beauty Facts scripts, and database migrations. **Tests and documentation** for this work. |
| Gemini | **Planning:** architecture and documentation. **Data:** first draft of the Open Beauty Facts script, which Copilot then adapted. |
| Claude Code | **Debugging:** failed saves and loads, ingredient lists read incorrectly, and tests that did not run on a fresh copy. **Features:** editing and deleting routines, more ingredient groups to avoid, shelf warnings, use-by dates, and account names. **Styling:** page design and phone layout. **Data:** checking ingredient names against EU CosIng, and checking where each ingredient list came from. **Tests** for this work. |

The agents were directed with [AGENTS.md](./AGENTS.md), the project instruction file with the conventions and approved requirements. It is committed with the code. A short summary is also at the end of [DEVLOG.md](./DEVLOG.md).
