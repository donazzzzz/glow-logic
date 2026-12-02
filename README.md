# GlowLogic

GlowLogic is an Angular project for a personal skincare and makeup catalog, vanity shelf, routine planner, and product-compatibility guide. Its approved target is to help people organize products and understand possible ingredient, formulation, sensitivity, and shelf-life concerns. It is not a medical or diagnostic tool.

## Current implementation status

**This repository is an in-progress application, not the completed proposal.** Status checked against the application and `DEVLOG.md` on December 3, 2026.

The catalog has an in-memory search field, but its product store starts empty. The routines view now has an initial in-memory AM/PM builder with optional skincare and makeup slots, including Eyes & Brows and Lips after setting spray, custom product entry, diagnostics, and session-only saving. It is not connected to persistent storage. Trending and profile views remain placeholders; login is not connected. Shelf routes and an in-memory store exist, but there is no verified persistent shelf workflow. Supabase service scaffolding exists, but no project is configured and the environment values are placeholders. The app has no verified live Vercel deployment or product dataset.

An initial pure INCI parser and compatibility engine now have focused unit tests. The engine checks selected active combinations, AM SPF omissions, face-layer base mismatches, selected allergens, and opened-product PAO dates across all assigned routine slots, including eyes and lips. Warnings include source links and visible severity labels/icons. Raw INCI parsing is used for diagnostics; custom products and saved routines remain in memory, and user-selected profile settings are not yet integrated with a profile UI or database. The configured tests also include a root-component smoke test. See [DEVLOG.md](./DEVLOG.md) for recorded setup work and verification; do not treat planned or placeholder features as complete.

## Approved project scope and remaining work

The requirements below are the approved project scope. Initial routine, parsing, and compatibility functionality is implemented as described; catalog/profile integration, persistence, and other listed features remain planned. See the detailed checklist in [AGENTS.md](./AGENTS.md), and consult the application and [DEVLOG.md](./DEVLOG.md) before treating any item as complete.

- **Catalog and digital shelf:** Populate a real product catalog; support searchable, URL-shareable catalog filters; allow users to save products and track opened dates, PAO shelf life, and notes.
- **AM/PM routines:** An initial routine builder is implemented with optional slots, name-plus-product save validation, custom product entry, and session-only saving. Product persistence and richer routine management remain planned.
- **INCI parsing and compatibility:** An initial standalone parser normalizes raw ingredient lists, infers water, silicone, oil, or unknown bases, and maps the approved active/allergen names. The initial compatibility engine covers ingredient, time-of-day, face-layer base, selected-allergen, and PAO checks with sourced, accessible warnings. Product-data/profile integration and broader verification remain planned. Unknown or incomplete data must remain unknown rather than trigger guessed base warnings.
- **Evidence for warnings:** The initial engine emits sourced warnings and has focused unit tests. Broader rule verification and data integration remain planned.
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
- **Implemented core logic:** `InciParserService` and `CompatibilityEngineService` under `src/app/core/services`, with typed product, routine, and warning models under `src/app/core/models`. Rule evaluation is deterministic and separate from UI components; broader verification and product-data integration remain planned.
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
