# MedMan Project Context (Read First)
- **Team:** 4 college freshers with no coding background building on Windows PowerShell (always use `npm.cmd`, not `npm`). Explain any manual steps in plain English.
- **Stack:** TanStack Start + Vite + React (`src/routes/`, `src/components/medman/`, `src/lib/medman/`), running locally on `http://localhost:8080/`.
- **Production (Vercel):** Live at `https://meditrack-sable.vercel.app` (Vercel project `godidt/meditrack`, Hobby plan); `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY` are configured in Vercel Environment Variables (no secret key).
- **Product Vision:** 3-phase healthcare logistics platform — Phase 1: personal/family reminders + stock keeper (built in localStorage first); Phase 2: local pharmacy refills; Phase 3: hospital adherence loop.
- **Current Prototype (Phase 1 complete in UI):**
  - 3 bottom tabs only: `Home`, `Schedule`, `Stock` (`Active Meds` + `Home Cabinet`).
  - Features built: Take/Skip/Undo with live auto-deduct, zero-stock lockout, decimal doses, single-box Name+Strength auto-`mg` parsing, duplicate batch merging (same name/strength/category/expiry) on add & edit, expiry badges, `≡` Home menu (3-day Dose History + Settings/Reset Demo Data), clickable mock Mom/Dad detail sheets, dummy prescription camera button.
- **Backend (Supabase — active project `MediTrack - asiaDB`, ref `vqpmxrixtupfvyhntzag`, region `ap-south-1` / Mumbai):**
  - **Do NOT target the old Ireland `MediTrack` project (`knxgyrqnaeogthfbfotx`, `eu-west-1`).** Always use **`MediTrack - asiaDB`** (`vqpmxrixtupfvyhntzag`, `ap-south-1`).
  - Only use `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY` (`sb_publishable_...`) in browser code. Keep any `sb_secret_` / `service_role` keys completely out of client code, `VITE_` vars, and Git.
  - Keep Row Level Security (RLS) enabled on every table. Harden `SECURITY DEFINER` functions with `SET search_path = ''`, schema-qualified names, explicit `auth.uid()` checks, and `REVOKE EXECUTE ... FROM PUBLIC, anon`.
  - Keep a "Continue in Demo Mode" path using the existing `localStorage` store for presentations.
  - Future roadmap notes: India compliance considerations (DPDP Act consent, Schedule H/H1 prescriptions, ABDM standards) apply before real patient/pharmacy/hospital rollout.

<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

## What Lovable manages

Rules outside this block are the project's own. Change the pieces below in
Lovable, not by hand. With the [Lovable MCP](https://mcp.lovable.dev)
connected, `send_message` asks Lovable to do it; otherwise ask the user to
use the editor.

- **Database.** Do not add or edit `supabase/migrations/` or `drizzle/`.
  Ask Lovable to change the schema.
- **Generated files.** Do not edit a file whose header says it is automatically
  generated.
- **AI gateway.** Keep model calls on Lovable's gateway, and keep
  `LOVABLE_API_KEY` out of browser code.
- **Connectors.** Lovable provides native connectors. `list_connectors` shows
  which are enabled; `get_connector_setup_url` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

## MedMan
- All app data lives in browser localStorage through `src/lib/medman/store.tsx`; no sign-in and no backend database (user's constraint for the prototype).
- Pure rules (stock days, colour levels, time slots) live in `src/lib/medman/calc.ts` with tests in `src/test/`; UI in `src/components/medman/`, one route file per bottom tab.

## Change & Progress Tracking Rule
- After completing any coding, bug-fix, or QA task, create `PROGRESS.md` in the project root if it does not exist yet, and prepend a concise dated entry at the top (do NOT overwrite older entries).
- Include these 5 short sections in plain English:
  1. **Date & Task:** Today's date + 1-line summary of the run.
  2. **QA Pass / Fail Table:** Check name, Status (Pass / Fail / Blocked), and short note (when QA checks were run).
  3. **Changes Made:** Exact files created or modified, with a plain-English before -> after note for each.
  4. **Commands & SQL Run:** Exact test/build outputs plus any SQL snippet I still need to run manually in Supabase.
  5. **Still Open / Delegated to Team:** What remains untested or needs manual checks by my teammates.
- Never include API keys, passwords, emails, or `.env.local` values in `PROGRESS.md`.
