# GlowLogic

GlowLogic is a skincare and makeup companion designed to help people organize their products, plan AM/PM routines, and understand potential ingredient, formulation, sensitivity, and shelf-life concerns. It provides informational guidance, not medical advice or diagnosis.

## Project status

The Angular application currently includes an initial INCI parser, a sourced compatibility engine, a catalog with URL-bound search/category/price-tier filters, profile allergen exclusions, a global medical-disclaimer/footer, catalog spotlight products on Trending, and an optional-step routine builder with Eyes & Brows (7), Lips (8), and Setting Spray (9) at the end of makeup routines. The catalog loads the 234-record supplied seed dataset at runtime. Catalog products, custom products, saved routines, and shelf items are currently kept in memory. **The application does not use Supabase at runtime yet.** A Supabase migration/import script is prepared, but the app is not connected and no remote database has been populated. Profile and persistent storage are still in progress.

Catalog filters use the `q`, `category`, and `tier` query parameters, so a filtered catalog can be bookmarked or shared.

See [AGENTS.md](./AGENTS.md) for approved requirements and [DEVLOG.md](./DEVLOG.md) for implementation decisions and verification notes.

The December 14 checkpoint is deployed at [GlowLogic on Vercel](https://glow-logic.vercel.app). It currently uses demo authentication and in-memory catalog/shelf state. The Vercel project is connected to the `donazzzzz/glow-logic` GitHub repository for automatic deployments.

## Data sources

The supplied seed dataset credits [Open Beauty Facts](https://world.openbeautyfacts.org) (Open Database License, ODbL) and the [Makeup API](http://makeup-api.herokuapp.com). EU CosIng is the planned reference for checking INCI names and synonyms. The supplied records currently have empty INCI ingredient lists, so no ingredient-based tags can be derived from them.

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
