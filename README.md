# GlowLogic — Skincare & Makeup Compatibility, Routine & Shelf-Life Manager

> **Live Application:** _Pending initial Vercel deployment_

## Overview

GlowLogic is a personal beauty catalog, vanity shelf tracker, AM/PM routine planner, and ingredient-compatibility web application built for skincare and makeup users—specifically tailored to my own daily collection and friends who test and combine multiple products.

People who layer skincare actives and complexion makeup frequently run into four practical problems:

1. Active-ingredient irritation from mixing incompatible skincare actives in the same routine.
2. Makeup pilling and separation from layering oil- or heavy silicone-based primers under water-based foundations.
3. Allergic reactions or sensitivities to hidden ingredients such as fragrance, essential oils, denatured alcohol, lanolin, or talc.
4. Expired products used past their Period-After-Opening (PAO) shelf life (`6M`, `12M`, `24M`).

GlowLogic solves this by providing a searchable catalog of 300 real products, a personal shelf with PAO countdowns, an AM/PM routine builder with real-time compatibility diagnostics, and a curated guide to trending products and what concerns they target.

---

## Key Features

### Must Have

- **Searchable Product Catalog (`/catalog`):** Browse real skincare and makeup products with keyword search (`?q=retinol`), multi-facet filtering (`?type=skincare|makeup`, `?base=water|silicone|oil`, `?allergySafe=true`), and client-side pagination (`?page=1`) bound to component inputs via `withComponentInputBinding()` so filtered views are bookmarkable and shareable.
- **Digital Vanity Shelf (`/shelf`, `/shelf/:id`, `/shelf/:id/edit`):** Save owned products from the catalog to a personal shelf, log opened dates, monitor remaining PAO shelf life, and edit product notes with a functional `canDeactivate` route guard (`unsavedChangesGuard`) preventing accidental loss of unsaved changes.
- **AM/PM Skincare & Makeup Routine Builder (`/routines`):** Step-by-step routine planner supporting proper layering order for both Skincare (`Cleanser → Toner → Serum → Eye Cream → Moisturizer → SPF [AM]`) and Makeup (`Skin Prep → Primer → Foundation → Concealer → Powder → Blush/Bronzer → Setting Spray`), paired with live compatibility alerts.
- **Multi-Layer Compatibility, Base-Layer & Allergy Rule Engine:** Automated TypeScript rule evaluation across three dimensions:
  - **Skincare Active Conflicts & Time-of-Day Rules:** Flags harsh combinations in the same routine (e.g., Retinol + AHA/BHA, Retinol + Benzoyl Peroxide, Vitamin C + Copper Peptides) and warns when photosensitizing actives are placed in an AM routine without sunscreen.
  - **Makeup Formulation Base Compatibility:** Compares primer, foundation, and concealer bases (water-based, silicone-based, oil-based) and flags pilling/separation risks when incompatible bases are layered together.
  - **Allergy & Sensitivity Checkboxes:** Lets users select allergens/sensitivities to avoid, automatically highlighting or filtering out matching products across the catalog, shelf, and routines.
- **Trending Products & Ingredient Guide (`/trending`):** Lazy-loaded section (`loadComponent` / `loadChildren`) showcasing trending skincare and makeup products, what skin/makeup concerns they are for, key active ingredients, and one-click addition to the user's shelf.
- **Allergy & Skin Profile (`/profile`):** Protected by a functional `canActivate` session guard (`/login?returnUrl=%2Fprofile`) where users configure their skin type and allergen exclusion checkboxes.

### Nice to Have

- **Safe Alternative Suggester:** Recommends compatible-base or allergy-free substitutes from the product catalog whenever a routine conflict or allergen warning is triggered.
- **Printable / Shareable Routine Summary:** Exports a clean formatted AM/PM routine checklist.

---

## Core Architecture & Compatibility Engine

The main technical challenge is designing a deterministic, extensible **Multi-Layer Compatibility & Routine Sequencing Engine** in TypeScript that evaluates three separate rule dimensions simultaneously without tangling UI components:

1. Pairwise skincare active-ingredient conflicts and AM/PM constraints (such as missing SPF).
2. Cross-step makeup formulation base mismatches (`water` vs. `silicone` vs. `oil`) across layered complexion products.
3. Dynamic user-selected allergen exclusions matched against normalized product ingredient tags.

**Approach:** Every product is modeled with normalized active tags, formulation base metadata, allergen flags, and step-order ranks, and the rule evaluators are implemented as pure, side-effect-free TypeScript functions inside a dedicated `CompatibilityEngineService`. Exposing diagnostics via Angular `computed()` signals keeps the UI reactive, allows easy addition of new rules during the checkpoint change request, and makes the core logic straightforward to verify with comprehensive unit tests.

---

## Dataset & Persistence

The catalog is populated with real skincare and makeup products (cleansers, toners, serums, moisturizers, sunscreens, primers, foundations, concealers, powders, blushes, etc.) extracted and normalized from open cosmetic datasets (**Open Beauty Facts** / **The Beauty API**). Each record includes brand, product name, category, routine step, formulation base, key active ingredients, allergen tags, PAO shelf-life duration (`6M`, `12M`, `24M`), and a functional summary of what the product is for, seeded into a Supabase PostgreSQL table alongside user-created shelf entries and routines.

---

## Technologies & AI Usage Disclosure

- **Angular 22 + TypeScript:** Covered in class; provides standalone components, Signals (`signal`, `computed`, `linkedSignal`) for reactive compatibility checks, `withComponentInputBinding()` for URL-driven search/filter and detail routes, lazy loading, and functional route guards (`canActivate`, `canDeactivate`).
- **Component-Scoped CSS & Custom SVG/CSS Visuals:** Uses Angular's built-in component `.css` scoping alongside global CSS custom properties (`src/styles.css`) and custom SVG/CSS swatch cards—eliminating external styling dependencies and broken third-party product image URLs while keeping mobile and desktop layouts responsive.
- **Supabase (PostgreSQL):** Stores the 300-product catalog, user shelf items, saved AM/PM routines, and allergy profiles, enabling real asynchronous requests with explicit loading, empty, and retryable error states.
- **Vercel:** Static hosting connected to GitHub for automatic deployments and SPA rewrite rules (`vercel.json`) so deep links and query-parameter URLs work reliably on refresh.
- **AI Tooling:** GitHub Copilot (Student Pro in VS Code, directed by a committed `AGENTS.md` instruction file) for incremental scaffolding and test generation, and Gemini for architecture planning and documentation.