# GlowLogic

GlowLogic is an Angular project for a personal skincare and makeup catalog, vanity shelf, routine planner, and product-compatibility guide. Its approved target is to help people organize products and understand possible ingredient, formulation, sensitivity, and shelf-life concerns. It is not a medical or diagnostic tool.

## Current implementation status

**This repository is a starter application, not the completed proposal.** Status checked against the application and `DEVLOG.md` on December 1, 2026.

The current code provides standalone Angular feature routes and a basic application shell. The catalog has an in-memory search field, but its product store starts empty; the routines, trending, profile, and login views are placeholders. Shelf routes and an in-memory store exist, but there is no verified persistent shelf workflow. The profile route uses an auth guard, but authentication is not connected. Supabase service scaffolding exists, but no project is configured and the environment values are placeholders. The app has no verified live Vercel deployment or product dataset.

An initial pure INCI parser and focused parser tests have now been added. Parsing is not yet integrated with a product data pipeline or UI, and the compatibility engine and its tests are not implemented. The configured tests also include a root-component smoke test. See [DEVLOG.md](./DEVLOG.md) for recorded setup work and verification; do not treat planned or placeholder features as complete.

## Approved project scope - not yet implemented

The professor-approved requirements below are the target for upcoming implementation. The detailed implementation checklist is in [AGENTS.md](./AGENTS.md).

- **Catalog and digital shelf:** Populate a real product catalog; support searchable, URL-shareable catalog filters; allow users to save products and track opened dates, PAO shelf life, and notes.
- **AM/PM routines:** Build a routine planner for skincare and makeup order, with sourced, understandable compatibility diagnostics.
- **INCI parsing and compatibility:** An initial standalone parser now normalizes raw ingredient lists, infers water, silicone, oil, or unknown bases, and maps the approved active/allergen names. Product-data integration and the separate compatibility engine for ingredient, time-of-day, makeup-base, and user-exclusion rules remain planned. Unknown or incomplete data must remain unknown rather than trigger guessed base warnings.
- **Evidence for warnings:** Each warning must provide a verifiable source label and URL. The rule engine and parser are to be independently testable TypeScript services.
- **Allergy profile, trending, and accessibility:** Add user-selected sensitivity exclusions, a curated trending-products and ingredient guide, explicit text and icon indicators for warning severity, visible labeled product swatches, and the required non-dismissible `Not Medical Advice` notices.
- **Optional ideas:** A compatible/sensitivity-aware alternative suggester and a printable/shareable routine summary are nice-to-have, not required implementation claims.

### Approved milestones

- **December 14, 2026 checkpoint:** Deployed working skeleton with demo login (`authGuard`), a real-data catalog with URL-bound filters, and a personal shelf.
- **December 27, 2026 final submission:** Complete application with AM/PM routines, full INCI parser and sourced compatibility engine with unit tests, trending products, allergy profile, accessibility requirements, and the checkpoint change request.

These are planned milestones, not evidence that the features have shipped or been deployed.

## Data sources and attribution plan

The following are the approved sources for future catalog and ingredient data integration:

- **Planned product-data attribution:** Open Beauty Facts ([world.openbeautyfacts.org](https://world.openbeautyfacts.org)), licensed under the Open Database License (ODbL). The application footer must display this credit when the data is integrated; the footer attribution is a requirement and has not been implemented yet.
- [Makeup API](http://makeup-api.herokuapp.com) for makeup catalog entries.
- EU CosIng (European Commission Cosmetic Ingredient Inventory) to verify INCI names and synonyms.

Product records are expected to retain the raw `ingredients_raw` and their `data_source`, so parsed attributes are traceable to their source. No claim is made that the catalog has been populated from these sources yet.

## Technology and architecture target

- **Current baseline:** Angular 22 and TypeScript, standalone components, lazy-loaded feature routes, and Angular Signals in stores.
- **Planned core logic:** `InciParserService` and `CompatibilityEngineService` under `src/app/core/services`, with typed product and warning models under `src/app/core/models`. Keep rule evaluation deterministic and separate from UI components.
- **Planned persistence:** Supabase PostgreSQL for product data and user-owned shelf, routines, and profile data. Supabase is not connected to a project yet; local environment configuration contains placeholders only.
- **Planned hosting:** Vercel with SPA rewrite handling. No live deployment is currently verified.
- **Visuals and responsive design:** Component-scoped CSS and custom CSS/SVG product swatches are part of the target; visible text labels and descriptive accessible names are required.

## Safety and accessibility requirements

- Show a visible, non-dismissible **Not Medical Advice** notice in the global application footer, the profile view, and the routine diagnostics panel.
- Never rely on color alone for warning severity. Each compatibility or allergen warning must include an inline SVG icon hidden from assistive technology (`aria-hidden="true"`) and the text label `High Risk`, `Caution`, or `Tip`.
- Custom product swatches must display a shade/formula name and a base label (`Water-Based`, `Silicone-Based`, `Oil-Based`, or `Unknown Base`) as well as a descriptive `aria-label`.
- Ingredient conflicts and exclusions are informational only and must be supported by sources; they must not be presented as medical advice.

## Development and AI disclosure

Follow the project conventions and implementation requirements in [AGENTS.md](./AGENTS.md). Keep [DEVLOG.md](./DEVLOG.md) current with actual progress, decisions, and corrections. Run focused tests for core logic as it is implemented; the existing smoke test alone is not sufficient.

GitHub Copilot in VS Code has been used for incremental scaffolding and test-generation assistance, and Gemini for architecture planning and documentation.
