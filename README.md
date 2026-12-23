# GlowLogic

GlowLogic is a skincare and makeup companion designed to help people organize their products, plan AM/PM routines, and understand potential ingredient, formulation, sensitivity, and shelf-life concerns. It provides informational guidance, not medical advice or diagnosis.

## Project status

The Angular application currently includes a Home dashboard with live catalog, shelf, routine, and ingredient-coverage counts; Supabase email/password sign-in/sign-up with persisted session restoration and guarded routes; an initial INCI parser; a sourced compatibility engine; a catalog with URL-bound search/category/price-tier/makeup-step filters; profile allergen exclusions; a global medical-disclaimer/footer; catalog spotlight products on Trending; and an optional-step routine builder. Local authentication is configured through the ignored `src/environments/environment.ts`, while checked-in environment files remain placeholders. Live account creation/sign-in has not yet been verified. The catalog loads the 234-record seed at runtime. Catalog products, custom products, saved routines, shelf items, and profile exclusions are not persisted to Supabase yet; the migration/importer are prepared but no remote database has been populated.

Catalog filters use the `q`, `category`, and `tier` query parameters, so a filtered catalog can be bookmarked or shared.

See [AGENTS.md](./AGENTS.md) for approved requirements and [DEVLOG.md](./DEVLOG.md) for implementation decisions and verification notes.

The December 14 checkpoint is deployed at [GlowLogic on Vercel](https://glow-logic.vercel.app). It currently uses demo authentication and in-memory catalog/shelf state. The Vercel project is connected to the `donazzzzz/glow-logic` GitHub repository for automatic deployments.

### Supabase authentication setup

Email/password sign-in, signup, session restoration, sign-out, and the profile route guard are implemented. Local development uses the ignored `src/environments/environment.ts`; this workspace now has its Supabase Project URL and public anon/publishable key configured there. `npm start` prepares a development environment from that file. Production builds use `SUPABASE_URL` and `SUPABASE_ANON_KEY` (or `SUPABASE_PUBLISHABLE_KEY`) supplied as Vercel build environment variables; without them the app safely builds with auth disabled. Enable email/password auth in Supabase and allow the local and deployed URLs in Auth redirect settings. Never put a service-role key in browser code. A real account sign-in has not yet been verified.

## Data sources

The supplied seed dataset credits [Open Beauty Facts](https://world.openbeautyfacts.org) (Open Database License, ODbL), the [Makeup API](http://makeup-api.herokuapp.com), and the official brand/manufacturer sources listed on each product. EU CosIng is the planned reference for checking INCI names and synonyms. All 234 catalog records now have an `ingredientsRaw` value, and every record has a normalized `dataSource`: Open Beauty Facts (ODbL), Makeup API, Official brand/manufacturer, Skinsort, Incidecoder, or Manually added. Thirty-one records also retain `sourceNotes` and `needsPackVerification` for partial, conflicting, reformulated, or unnormalized formulas; users should verify those products against the pack.

### Adding Open Beauty Facts ingredient lists

Preview matches without changing the seed with `npm run enrich:inci -- --dry-run --limit=10`. Target a product with `npm run enrich:inci -- --dry-run --only="brand product name"`. Run `npm run enrich:inci` to check all currently blank entries in `supabase/seed/products.json`. The script tries a full and simplified name query, but still requires a strong brand and product-name match; names listing multiple numeric variants are skipped. It makes requests sequentially, records `Open Beauty Facts (ODbL)` as the source, only fills blank ingredient fields, and leaves missing or ambiguous matches unchanged. It can also be given a JSON file path after the command.

The app loads the seed file at runtime, so newly enriched records are available to the INCI parser without a database import.

### Importing the product dataset into Supabase

1. Apply `supabase/migrations/20261203182000_create_products.sql` in the Supabase SQL Editor.
2. Set `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` in your local shell. Do not commit the service-role key.
3. Run `npm run seed:products` to upsert `supabase/seed/products.json` by product ID. To validate the data without connecting to Supabase, run `npm run seed:products -- --dry-run`.

The migration allows public read access to catalog records; writes are performed by the one-time importer using the service-role key.

## Safety and accessibility

Compatibility results are informational and should not replace professional advice. The application is intended to show warning severity with both text and icons and to provide clear, accessible labels.

## Development

This project uses Angular and TypeScript. Run `npm test -- --watch=false` for the configured tests and `npm run build` for a production build. Follow [AGENTS.md](./AGENTS.md) for project conventions and update [DEVLOG.md](./DEVLOG.md) with actual implementation progress.

GitHub Copilot in VS Code has assisted with incremental implementation and testing; Gemini was used for architecture planning and documentation.
