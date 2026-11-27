# GlowLogic project instructions

- Keep Angular components standalone and follow the feature-folder structure under `src/app`.
- Keep Supabase credentials in the ignored `src/environments/environment.ts`; never commit real secrets.
- Update `DEVLOG.md` as work happens, using honest dates and concise notes about decisions, setbacks, AI assistance, and corrections. Do not invent work or history.
- Distinguish implemented functionality from planned features in documentation; do not describe placeholders as complete.
- Make changes incrementally so the author can review and explain them. Prefer meaningful tests for core behavior over smoke tests alone.
- Keep route-specific behavior in the owning feature and shared UI in `src/app/shared`.