# Development Log

## 2026-11-27

- Started from an existing Angular feature skeleton with route placeholders. Added Angular CLI project/build configuration and scripts in the existing workspace rather than creating a nested project.
- Added the Supabase JavaScript client. Supabase is not connected to a project yet; the ignored local environment file contains placeholders only.
- Generated Angular environment configuration. The CLI initially added a development file replacement that would have hidden the existing Supabase settings; noticed this during review, removed the replacement, and kept the placeholder fields consistent across the example and development environment files.
- The first test run found no tests. Added a root-component smoke test so the configured test runner has a test; this is only a setup check and does not satisfy the requirement for meaningful tests of core logic.
- Production and development builds pass, and the smoke test passes. The catalog has no real product data, and the routines and backend flows remain incomplete.
- AI assistance: GitHub Copilot in VS Code generated the initial Angular CLI baseline and helped add the environment setup and smoke test. I reviewed the generated setup and corrected the development environment replacement after noticing the configuration mismatch.

## 2026-12-01

- Reviewed the full professor approval feedback and documented its parser, compatibility, sourcing, accessibility, data, testing, and milestone requirements in `AGENTS.md` for a later implementation pass.
- Updated `README.md` to distinguish the existing route and service scaffolding from approved but unfinished features, and to record the approved data-source attribution requirements.
- This was a documentation-only change. No application features were implemented or tested; code implementation is deferred to a later run.

## 2026-12-01 (implementation started)

- Added the initial standalone `InciParserService` and product-model types for base, active, and allergen categories. The parser normalizes raw ingredient lists, maps the approved ingredient names, returns `unknown` with empty tags for incomplete input, and keeps ingredient matches by category for future sourced warnings.
- Added focused parser tests covering base inference, incomplete lists, every approved active/allergen mapping, concentration annotations, and the fatty-alcohol exception.
- The first test run exposed that removing all parentheses corrupted the valid INCI name `bis(tripeptide-1) copper acetate`. Adjusted normalization to preserve parentheses within ingredient names while removing separate annotations; the focused tests then passed.
- Verification: all 10 parser tests pass; the production Angular build passes. No compatibility engine, product-data integration, UI, or warning sources have been implemented in this slice.
- AI assistance: GitHub Copilot helped draft the parser and tests; reviewed the failed test output and corrected normalization before verification passed.
- Review before committing found that a generic ingredient-name `-ate` suffix could incorrectly classify compounds such as sodium hyaluronate as oil. Replaced that broad match with conservative known oil/ester names, added a regression test, and switched the main base-inference examples to ingredient lists and source URLs from official product pages. Incomplete lists retain normalized tokens while still returning unknown with no inferred active/allergen tags.
- Hardened parenthetical annotation removal to handle labels attached without a space while preserving the explicit `bis(tripeptide-1)` INCI name. Verification at that stage: all 13 configured tests passed (12 parser tests and the application smoke test), and the production build passed.
- A further review expanded regression tests to cover every explicitly listed silicone and carrier-oil name, all supported oil-esters, the specified water aliases, semicolon splitting, and silicone precedence in positions 2-3 and 4-5. Final verification: all 19 configured tests pass (18 parser tests and the application smoke test), the production build passes, Prettier checks pass for every changed source/doc file, and `git diff --check` is clean.

## 2026-12-03 (previous session)

- Read `AGENTS.md` and the available professor feedback. The specifically named `copilot_requirements_update.md` was not present in the repository or Downloads, so implementation was checked against the available `professor_feedback_copilot_requirements.md` and the detailed current task.
- Added routine domain types and ordered metadata. Every skincare and makeup slot is optional; makeup now includes Eyes & Brows (order 8) and Lips (order 9) after Setting Spray (order 7).
- Replaced the routines placeholder with an accessible AM/PM builder. Products may be selected from the catalog or entered as a custom, explicitly unverified product; routines save to an in-memory root store only when named and at least one slot is assigned.
- Added a compatibility engine for active combination cautions, AM retinoid/AHA/BHA-without-SPF, routine ordering, face-layer base mismatches across populated moisturizer/SPF/primer/foundation/concealer steps, selected allergen categories, and expired PAO on every populated slot. Base checks exclude eyes/brows and lips and skip unknown bases. Warnings have source links, SVG icons, and visible severity labels.
- Source review kept ingredient-combination messaging cautious and formula-specific; added relevant dermatology/cosmetic-science and regulatory citations, including category-specific fragrance, essential-oil, and lanolin references.
- Expanded tests for lip/eye allergen and PAO warnings, no eye/lip pilling warnings, adjacent populated face layers across empty slots, AM SPF warnings, warning citations/labels, optional slots, custom products, save-button conditions, and accessible warning rendering.
- An initial Angular template compile caught malformed custom-entry markup; corrected it before verification. A test then showed that combining multiple allergen categories into a single warning could not provide a category-specific source, so warnings now cite each matched category separately.
- Final documentation review corrected the README's status headings and architecture section to distinguish implemented routine/parser/engine functionality from the remaining project scope, and aligned the AGENTS checklist with optional routine slots, populated face-layer comparisons, and string product IDs.
- Final verification: all 37 tests pass (36 feature/parser tests and the root smoke test), production build passes, Prettier checks pass, and `git diff --check` is clean.
- Updated the makeup presentation order per user request: Eyes & Brows (order 8) and Lips (order 9) now precede Setting Spray (order 7), which is displayed last. Updated the routine-order engine, accessible UI hint, README/checklist, and tests for the revised order.
- Renumbered the reordered makeup steps consecutively as requested: Eyes & Brows 7, Lips 8, and Setting Spray 9. The displayed step sequence stays unchanged.
- Simplified the README to focus on the app's goal, concise implementation status, data-source plan, safety, and development commands; the detailed approved checklist remains in `AGENTS.md`.
- Added the provided 234-product JSON file to `supabase/seed/products.json`, plus a proposed catalog-table migration and a repeatable upsert importer. The importer supports dry-run validation and requires `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` only when writing.
- The seed importer dry run validated all 234 records. The migration was not applied, no database was populated, and the app catalog was not connected to Supabase. Local Supabase settings remain placeholders. The source dataset has no INCI ingredient values, so it cannot provide ingredient-derived tags.
- AI assistance: GitHub Copilot prepared the migration, import script, and documentation; the JSON record count, unique IDs, required fields, and empty ingredient-list status were checked before the importer was added.

## 2026-12-03 (later session)

- Added catalog search plus category and price-tier filters, synchronized to the `q`, `category`, and `tier` URL query parameters. Added store tests for case-insensitive search, combined filters, and invalid values, and component tests for restoring and updating URL state.
- Added an optional product tier field to the product model to support filtering while keeping existing product fixtures compatible.
- Catalog search and category/price-tier filters are URL-bound; product data remains in the in-memory catalog store. Supabase is not used by the running application, and there were no database writes in this session.
- Split the December 3 log into earlier-session and current-session work so the routine/seed preparation is distinct from the catalog-filter implementation and its verification.
- Verification after these changes: all 43 Angular tests pass, the production build passes, catalog files pass Prettier, and `git diff --check` is clean.

## 2026-12-09

- Added an in-memory demo login flow with a `Continue with demo` action that sets `SessionService.isAuthenticated` and redirects to the catalog.
- Completed in-memory personal shelf behavior: catalog products can be added or removed, shelf items can be removed, and shelf notes can be edited with unsaved-change detection. Added duplicate-prevention and removal/notes coverage to `ShelfStoreService`.
- Added runtime catalog hydration from `supabase/seed/products.json` through a browser asset configured in `angular.json`. The catalog store now derives parser tags when INCI data is present and exposes loading/error states.
- Deployed the working skeleton to Vercel at https://glow-logic.vercel.app. Verified the live `/assets/seed/products.json` endpoint serves all 234 records.
- Connected the Vercel project to the `donazzzzz/glow-logic` GitHub repository. The Vercel GitHub App is installed and has repository access, enabling automatic deployments.
- Fixed the Vercel production build by changing `SupabaseService` from the ignored local `environment.ts` import to the tracked `environment.development.ts` placeholder. This prevents GitHub clones from missing the module while keeping real credentials out of source control.
- Added profile allergen exclusion controls backed by `SessionService`, plus a persistent global footer with the `Not Medical Advice` disclaimer and ODbL/Makeup API attribution.
- Replaced the trending placeholder with a deterministic skincare catalog spotlight; it does not invent popularity rankings or metrics.
- Verification: all 48 Angular tests pass, the production build succeeds, and `git diff --check` is clean.
- AI assistance: GitHub Copilot implemented demo login, shelf behavior, runtime seed loading, deployment setup, and verification. No Supabase credentials or remote authentication/persistence were added.

## 2026-12-12

- Added an accessible product-card status when INCI data is missing or blank, clarifying that ingredient checks are limited. Added focused component tests for missing, whitespace-only, and present ingredient data.
- Verification: all 50 Angular tests pass, including the 2 product-card tests; the production build passes.
- AI assistance: GitHub Copilot implemented the status and component tests.

## 2026-12-19

- Reviewed the suggested Open Beauty Facts fetch script. Its hard-coded `public/data` path did not match the app's `supabase/seed/products.json` runtime data, and brand-substring matching could attach a different product's formula.
- Added `npm run enrich:inci` with sequential full-name and simplified-name API queries, conservative brand and product-name matching, dry-run, limit, and targeted-product options, preservation of existing ingredient values, source attribution, and atomic JSON writes. A narrowly verified fallback accepts an exact brand-plus-product title when OBF's separate brand field is misspelled; product rows listing multiple numeric variants are skipped.
- Retrieved ingredient lists for 21 of 234 products from Open Beauty Facts; 213 remained blank because no confident ingredient-bearing match was available. Broadened searches to try simplified product names, added the verified exact rose-hip oil listing, and rejected an SPF 50 candidate for the catalog's combined SPF 40 / 50 product. No formulas were guessed.
- Verification: all 50 Angular tests passed, the production build passed, and the OBF seed importer dry run validated all 234 records. No database writes were made.
- AI assistance: Gemini supplied the initial fetcher for review; GitHub Copilot tested and adapted it against the actual data path, API responses, and project field conventions.

## 2026-12-22

- Reviewed the later hand-edited runtime seed: 68 of 234 products now have ingredient text, and 166 remain blank. The 47 additions beyond the automated OBF set include manually researched entries; several lists are marked partial, version-specific, conflicting, or not normalized. Ingredient population remains a small, unfinished project task.
- Checked product naming for duplicate IDs, duplicate normalized names, and close same-brand matches. No duplicate names were found; reviewed the distinct Dr. Althea mist/cream and e.l.f. primer variants. Flagged the Tretinoin entry because its title covers two strengths while the listed INCI is for 0.05% only, and noted version/normalization caveats on other products. The root JSON copy differs from the runtime seed and was not overwritten.
- Reclassified the Tretinoin product from the unused `pharmacy` tier to the existing `drugstore` tier as the lower-price category, then removed `pharmacy` from the catalog tier options and importer validation.
- Updated the README to distinguish the initial automated OBF coverage from the current hand-edited total. Added a local, gitignored `TODO.md` covering remaining ingredient work, authentication/persistence, homepage and visual polish, the routines-script reminder, and final verification.
- The app still uses demo login and in-memory routine/shelf state; real authentication and persistence were not implemented in this slice.
- Verification: all 52 Angular tests pass; the production build passes; Prettier and `git diff --check` pass. The seed importer dry run validates all 234 current records. No database writes were made.

## 2026-12-23

- Removed Skin Prep from makeup routines, split Blush and Bronzer into separate steps, standardized the 15 bronzer/highlighter seed records to the `bronzer` routine tag, and filtered each routine dropdown by the product's `routineStep`. Updated compatibility ordering, focused dropdown coverage, and the approved step order.
- Created the Home dashboard at `/` with live catalog, shelf, routine, and ingredient-coverage metrics, recent shelf/routine states, and links into the app. Reworked the shared navigation/footer and global typography, color tokens, focus styling, and responsive layout.
- Used the user-provided makeup-swatches photo as the homepage hero image, stored locally at `public/images/homepage-makeup.webp` and verified in the browser.
- Removed the Setting Spray-only dotted border, background, and padding so it matches the other routine steps.
- Replaced the navigation dropdown with a three-line hamburger button and accessible left-side navigation panel. Added separate URL-bound skincare and makeup step filters to the catalog, so switching category reveals the matching routine-step choices.
- Recovered 31 source caveats from the prior seed and stored them in `sourceNotes`. Added `needsPackVerification: true` to exactly those 31 records and badges in My Shelf list/detail views; shared Catalog and Trending cards remain uncluttered. The remaining records still require pack/reformulation verification and are not described as fully verified.
- Rechecked compatibility diagnostics against populated catalog formulas: added catalog-based retinoid/acid, retinoid/benzoyl peroxide, vitamin C/copper peptide, and AM retinal/SPF coverage. Added retinoid `tretinoin` and vitamin C `3-o-ethyl ascorbic acid` parser synonyms found in the seed.

## 2026-12-23 (data normalization)

- Populated `supabase/seed/products.json` with the complete 234-record ingredient dataset and normalized all product data sources. Removed the unused duplicate root JSON copy.
- Normalized every `dataSource` to the approved labels: Open Beauty Facts (ODbL), Makeup API, Official brand/manufacturer, Skinsort, Incidecoder, or Manually added. Added the source labels to the product model and importer/migration validation.
- Verification summary: 234 populated ingredient lists; 205 Open Beauty Facts, 14 Incidecoder, 6 Skinsort, 8 Manually added, and 1 Official brand/manufacturer record.

## 2026-12-24

- Replaced the demo login action with Supabase email/password sign-in and account creation, session restoration, sign-out, and an auth guard that waits for session initialization. Added a build-time config generator: local development reads ignored `environment.ts`, while production reads Vercel environment variables and falls back to placeholders without failing the build.
- Created the Supabase project, confirmed email/password signup and email confirmation are enabled, set local/deployed auth redirect URLs, and configured the ignored local environment with the public project URL/key. Restarted `ng serve`; the login form now enables. No real account sign-in has been performed yet; Vercel variables and production redirects still need setup.
- Verification: all 65 Angular tests pass, the production build includes the WebP asset, and browser checks at 1440px and 390px confirm the image loads, dashboard metrics fit in the desktop first view, mobile navigation has no horizontal overflow, and Setting Spray uses the standard slot style. Prettier and `git diff --check` pass.
- Committed and pushed the Supabase authentication and Vercel build-environment setup (`dc9c7fc`), followed by a production auth-status copy correction (`8861296`). Vercel reports the latest production deployment as Ready.
- Added the Supabase project URL and publishable key to Vercel Production variables. Set the Supabase Site URL to `https://glow-logic.vercel.app`; the redirect allowlist retains the production domain and local development URL.
- The user created an account. Verified the production `/profile` route loads and remains available after a browser refresh, confirming the guarded route and session restoration. The user subsequently confirmed sign-out and fresh account creation work. A separate fresh sign-in with existing credentials and the phone confirmation-link flow remain to be checked.
- One HTTP 400 appeared in the browser log during profile testing, but the page rendered and survived refresh. Its request source was not identified and should be checked if it recurs.
- Verification: the full 65-test suite and production build passed during the auth implementation; the focused login test passed after the final copy edit; Vercel completed the latest production deployment. No shelf, routine, or profile data persistence to the database was added.
- Added a Supabase migration for authenticated shelf items and routines with row-level security. Shelf items store the full product snapshot and notes; routines store the routine name, AM/PM period, and slot selection.
- Updated the shelf and routine stores to load account-owned records after authentication and clear local account data on sign-out. Signed-out users retain in-memory behavior, and routine saves now disclose whether the save is local or account-synced.
- Profile exclusions continue to use the existing `user_preferences` table and RLS policies.
- Applied the `user_preferences`, `shelf_items`, and `routines` migrations to the production Supabase project through the SQL editor.
- Verification confirmed that all three tables exist and RLS is enabled. Policy inspection found 11 owner-scoped policies covering preference, shelf, and routine insert/read/update/delete operations.
- Browser verification on the deployed app confirmed account routine saving and refresh restoration, profile allergen selection and refresh restoration, and shelf add/remove plus refresh behavior. AM retinoid diagnostics correctly showed the missing-SPF caution and cleared it after SPF was assigned.
- Removed the synthetic `Admin Persistence Check` routine after verification. Before cleanup, the SQL count returned one matching row; after the confirmed delete, the count returned zero, and the routine disappeared from the deployed app.
- Applied the user's updated ingredient records and normalized the names of all 31 package-verification records. Changed the Tretin product name to `Tretinoin Cream 0.05%`; the waterproof Lash Princess name was already present in the user's JSON update.
- Updated the 31 flagged products to the approved `Incidecoder` data-source label based on the user's manual INKEEDecoder review. Kept package-verification flags because online manual review does not confirm the exact package/formula in hand.
- Follow-up: removed the obsolete `needsPackVerification` flags and stale `sourceNotes` from those 31 reviewed seed records, along with the shelf badge and importer flag mapping. Updated the README and source-note tests; no claim of in-person package verification is made.
- Checked all 134 makeup catalog records against the 931-record Makeup API response. Only Benefit Hoola Matte Bronzer had an exact brand/name/product-type match; retained existing source labels for ambiguous candidates. Added a distinct `ingredientsSource` so Hoola can credit the Makeup API catalog entry without obscuring its Open Beauty Facts ingredient-list source.
- Queried the [official EU CosIng advanced search](https://ec.europa.eu/growth/tools-databases/cosing/advanced) for `RETINAL`, `3-O-ETHYL ASCORBIC ACID`, `RETINOL`, `RETINYL PALMITATE`, and Tretinoin (INN). These records support the parser's existing mappings; the broader seed ingredient/synonym audit remains unfinished. CosIng is informational and does not establish regulatory approval.
- Added an importer fallback and a products-table migration to backfill and persist `ingredients_source`. The migration has not been applied to the production Supabase project.

## 2026-12-26

- Addressed professor feedback on silent shelf failures. Adding, removing, or editing notes on a shelf item now checks the account save result. If the save fails, the change is undone so the shelf matches the account, and a dismissible message names the product. Notes typed on the edit page stay in the text box and still count as unsaved.
- Addressed professor feedback on running tests from a fresh copy. Tests used the development build configuration, which needs an environment file that only the start/build scripts generate. Added a separate `testing` configuration that uses the tracked placeholder settings, so tests need no generated file and do not load real Supabase credentials.
- Removed the `Not Medical Advice` card from routine diagnostics and the profile page at the author's request because it repeated the global footer, which still shows the disclaimer on every page. This differs from the approved checklist in `AGENTS.md`, which lists all three places.
- Applied the same save check to routines, which previously showed "Routine saved to your account" before the save finished. The confirmation now appears only after a successful save; a failed save is reported, taken off the saved list, and the form is kept for another try. Shelf and routines share this logic in a new `AccountSaveService`.
- Fixed shelf notes appearing empty after refreshing the edit page, where saving could have overwritten the stored notes. The page now fills in the notes once the shelf has loaded.
- Verification: all 81 tests pass in a clean copy without generated environment files, and the production build passes. A headless browser check with an unreachable test server confirmed the message appears and the failed add is undone at desktop and mobile widths, and that routines and profile each show the disclaimer once. A second check with a stand-in account server confirmed the failed routine save, a successful retry, and notes loading after a refresh.
- AI assistance: Claude Code implemented and tested these changes.
- Fixed ingredient classification after finding that combined labels such as `Aqua/Water` were not recognized: only 6 of 234 catalog products had a water base and 147 were unknown. The parser now reads synonym labels (`Aqua/Water`, `Aroma / Flavor`, names in brackets), keeps commas inside names such as `1,2-Hexanediol`, ignores invisible characters, and starts base inference after actives that some labels list first. The catalog is now 117 water, 51 silicone, 43 oil, and 23 unknown.
- Extended the approved ingredient lists with names found in the seed: plain `Alcohol` (the INCI name for ethanol), further EU-listed fragrance allergens and UV filters, essential oils by plant name, and common oil-phase esters and waxes. Checked the fragrance allergens against Annex III and the UV filters against Annex VI of Regulation 1223/2009 (UK-retained text). Titanium dioxide and zinc oxide labelled with a Colour Index number are treated as pigments, not UV filters.
- Cleaned typographic defects in the seed only: 25 zero-width characters, `Benzylalcohol`, and a stray `and` before `Parfum/Fragrance`. No ingredients were added or removed.
- Products that stay unknown are mainly pressed powders, alcohol or propellant sprays, single-ingredient oils (under the three-ingredient minimum), and two products (Vanicream cleanser and PanOxyl wash) whose lists are alphabetical and therefore do not show the main ingredient.
- Verification: compared every catalog product before and after the change, all 91 tests pass in a clean copy, the production build passes, and the seed importer dry run validates 234 records.
- Added six allergen exclusions: parabens, sulfate cleansers, propolis and bee products, dyes, metals (nickel, cobalt, chromium, gold, copper), and propylene glycol. Each has a sourced High Risk warning; the category list now lives in one place in the product model. Mineral salts such as magnesium sulfate, mineral pigments (Colour Index 77xxx) as dyes, and synthetic beeswax are deliberately not matched. Copper warnings cite a separate *Contact Dermatitis* review, because the general metals source does not cover copper.
- Added a migration that lets `user_preferences` store the new categories. The author applied it to the production Supabase project through the SQL Editor.
- Verification: all 95 tests pass in a clean copy, the production build passes, and the matched ingredients were reviewed for all 234 catalog products.
- Added editing and deleting of saved routines. Edit loads a routine, including custom products, into the builder and updates it in place; Delete asks for confirmation first. Failed changes are undone and reported. Opening a routine while the form has unsaved changes also asks first.
- Signing in now opens the homepage instead of the catalog, and visiting `/login` while already signed in redirects there.
- Verification: all 105 tests pass in a clean copy and the production build passes within its size budget. A headless browser check with a stand-in account server covered editing, a failed delete, a successful delete, and the login redirect.
- Moved saved routines to the top of the Routines page.
- Added High Risk sensitivity warnings to the shelf list and shelf product pages, based on the exclusions in the profile, with a summary of how many shelf products match. Routines and shelf now share one warning-list component, so both show the same icon, severity label, matched ingredients, and source.
- Verification: all 108 tests pass in a clean copy, the production build passes, and both pages were checked in a headless browser (the shelf at desktop and phone widths).
- Creating an account now requires a name, on its own form separate from signing in. The name is stored in the Supabase account's user metadata, so no table change was needed, and it can be added or changed on the profile page (accounts created earlier have none yet).
- Restyled the side menu: page links at the top and Profile at the bottom with the account name underneath, shortened with an ellipsis when too long. Escape closes the menu. Sign out moved from the menu to the profile page.
- Verification: all 113 tests pass in a clean copy and the production build passes. A headless browser check with a stand-in account server covered a long name, changing the name, signing out, and the required-name message.
- Considered removing the Trending page, which lists the first 12 skincare products and has no real popularity data. Kept it for now because it is part of the approved final scope; the author is asking the professor whether it can be dropped.
- Restyled Catalog, Shelf, Routines, Trending, Profile, sign-in, and the not-found page to match Home: the same colours, square corners, headings, and one shared button and form-field style. The shelf button now sits inside each product card.
- Product cards now show a formula swatch with its base label (`Water-Based`, `Silicone-Based`, `Oil-Based`, or `Unknown Base`), as required by the approved checklist. The colour stands for the base type, not the product's real shade.
- Fixed phone layout: full-width catalog filters, two-column product cards, larger buttons and checkboxes, a centred header, and a tidier footer. The catalog shows 24 products at a time with a "Show more products" button, because the full list was about 33,000 pixels tall on a phone. New pages open at the top instead of keeping the previous scroll position.
- Removing a product from its own page now returns to the shelf instead of leaving a "not found" message.
- The first version pushed the initial bundle to 506.75 kB, over the 500 kB budget. Moved the Home-only styles into the Home component and replaced the router scroll feature with a one-line scroll, which brought it to 498.59 kB.
- Verification: all 117 tests pass in a clean copy and the production build passes. Checked every page in a headless browser with a stand-in account server at 1280 and 390 px, and confirmed no sideways scrolling at 390 or 320 px.
- Follow-up from the author's review: rounded all corners slightly (this replaces the square corners above), changed the silicone swatch from lavender to rose so it stands apart from the water blue, and gave High Risk and Caution warnings solid tinted backgrounds.
- Virgin Coconut Oil and Rose Hip Seed Oil showed as `Unknown Base` because lists with fewer than three ingredients count as incomplete. At the author's request, a list that is one pure oil now counts as oil-based. This is a narrow exception to the three-ingredient rule in `AGENTS.md`; all other short lists stay unknown. The catalog is now 117 water, 51 silicone, 45 oil, and 21 unknown.
