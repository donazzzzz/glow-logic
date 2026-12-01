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
