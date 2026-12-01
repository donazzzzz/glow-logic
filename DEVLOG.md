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
