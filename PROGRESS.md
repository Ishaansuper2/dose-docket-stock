# MedMan Progress Log

## 2027-01-01 — UI Copy Update: "Ongoing (Daily)" → "Chronic / Daily"

### 1. Date & Task
- **Date:** 2027-01-01
- **Task:** Changed user-facing `"Ongoing (Daily)"` and `"Ongoing"` labels to `"Chronic / Daily"` based on first-time tester feedback (all internal `ongoing` fields/columns left untouched).

### 2. QA Pass / Fail Table
| Check | Status | Notes |
| --- | --- | --- |
| Search & Update Visible Labels | Pass | Updated 2 visible strings (`MedicineFormDialog.tsx:355` and `calc.ts:61`); no other user-facing `Ongoing` strings found. |
| Internal `ongoing` Field Preservation | Pass | Left `ongoing` untouched across `types.ts`, `calc.ts`, `sync.ts`, `sample-data.ts`, `MedicineFormDialog.tsx`, tests, and Supabase SQL. |
| Typecheck / Tests / Build | Pass | `tsc --noEmit` (`0`), `npm.cmd test` (**28/28 passed**), `npm.cmd run build` (`0`). |

### 3. Changes Made
- `src/components/medman/MedicineFormDialog.tsx:355` — **Before:** `Ongoing (Daily)`. **After:** `Chronic / Daily`.
- `src/lib/medman/calc.ts:61` — **Before:** `courseLabel()` returned `"Ongoing"` (shown on `ScheduleTab.tsx` routine cards). **After:** returns `"Chronic / Daily"`.
- `PROGRESS.md` — Prepended this dated entry.

### 4. Commands & SQL Run
- PowerShell `Select-String` scan for `Ongoing` across `src/`.
- `npx.cmd tsc --noEmit`: exit 0.
- `npm.cmd test`: 3 passed (28/28 tests).
- `npm.cmd run build`: exit 0.
- No SQL changes.

### 5. Still Open / Delegated to Team
- Commit and push alongside the earlier pre-presentation cleanups so Vercel (`https://meditrack-sable.vercel.app`) updates live.

## 2027-01-01 — Pre-Presentation Cleanup (3 Items from `QA_REPORT.md`)

### 1. Date & Task
- **Date:** 2027-01-01
- **Task:** Completed the 3 targeted pre-presentation cleanups from `QA_REPORT.md`: enabled past expiry years (`thisYear - 2`), deleted unused `public/favicon.ico`, and removed the 1 leftover `QA-TestMed` snapshot row from `MediTrack - asiaDB`.

### 2. QA Pass / Fail Table
| Check | Status | Notes |
| --- | --- | --- |
| Past Expiry Year Dropdown (`MedicineFormDialog.tsx`) | Pass | `firstYear` now starts at `thisYear - 2` (`2025–2037` in `2027`), allowing `Dec 2026` selection. Expiry badge logic & tests untouched. |
| Remove `public/favicon.ico` | Pass | Deleted `public/favicon.ico`; left `public/favicon.svg`, `public/robots.txt`, and `src/lib/lovable-error-reporting.ts` untouched. |
| Cleanup `QA-TestMed` Row (`MediTrack - asiaDB`) | Pass | Deleted 1 row (`id: 569600bb-691d-424c-b6da-36a5f5fb039a`); follow-up `SELECT` confirmed **0** `QA-TestMed` rows remain in `public.dose_logs`. |
| Typecheck / Tests / Build | Pass | `tsc --noEmit` (`0`), `npm.cmd test` (**28/28 passed**), `npm.cmd run build` (`0`). |

### 3. Changes Made
- `src/components/medman/MedicineFormDialog.tsx` — **Before:** `firstYear` started at `thisYear` (`2027–2037`). **After:** `firstYear` starts at `thisYear - 2` (`2025–2037`).
- `public/favicon.ico` — **Deleted** (unused legacy icon; `public/favicon.svg` remains active).
- Live `MediTrack - asiaDB` (`public.dose_logs`) — Deleted the single leftover `QA-TestMed` snapshot row.
- `PROGRESS.md` — Prepended this dated entry.

### 4. Commands & SQL Run
- Ran cleanup `DELETE` on `MediTrack - asiaDB` (`vqpmxrixtupfvyhntzag`) via Supabase MCP (`deleted_count = 1`), then confirmed `select count(*) from public.dose_logs where medicine_name = 'QA-TestMed';` → `0`.
- `npx.cmd tsc --noEmit`: exit 0.
- `npm.cmd test`: 3 passed (28/28 tests).
- `npm.cmd run build`: exit 0.

### 5. Still Open / Delegated to Team
- Commit and push (`MedicineFormDialog.tsx`, deleted `public/favicon.ico`, `QA_REPORT.md`, `PROGRESS.md`) so Vercel (`https://meditrack-sable.vercel.app`) redeploys with both P2 fixes.

## 2027-01-01 — Full Read-Only QA Audit (`QA_REPORT.md`)

### 1. Date & Task
- **Date:** 2027-01-01
- **Task:** Completed a full read-only QA audit across code/tests/build, live Vercel Demo Mode (`390×844` + desktop), live signed-in Account A persistence & Family member sheet, and read-only Supabase (`MediTrack - asiaDB`). Saved structured report to `QA_REPORT.md`.

### 2. QA Pass / Fail Table
| Check | Status | Notes |
| --- | --- | --- |
| Full QA Scorecard (48 checks) | Pass | **41 Pass · 2 Fail (P2) · 5 Needs Human Check · 0 Blocked**. Zero P0/P1 bugs. Full table in `QA_REPORT.md`. |
| Code, Tests, Build & Git Hygiene | Pass | `tsc --noEmit` exit `0`, `npm.cmd test` **28/28 passed**, `npm.cmd run build` exit `0`, `main` clean/pushed (`e9fc4dc`), `.env.local` untracked, 0 secrets/legacy refs in `src/`. |
| Live Vercel Demo Mode & Signed-In QA | Pass | 0 console errors, 0 failed HTTP requests. Verified Take/Skip/Undo, decimal `0.5`, zero-stock lock, duplicate merge on Add/Edit, Home Cabinet, 3-day Dose History snapshot, and live future `PM` dose minute-boundary (`Saridon 11:58 PM` in Upcoming only). |
| Read-Only Supabase (`MediTrack - asiaDB`) | Pass | 5 tables (RLS + 4 policies each), 4 hardened RPCs, 4 `supabase_realtime` tables active, 0 red Security errors, 0 Performance warnings/unindexed FKs. |
| P2 Findings | Warning | (1) `Expiry year` dropdown starts at `2027` so `Dec 2026` can't be picked in UI; (2) leftover `public/favicon.ico` (20,373 bytes) still on disk. |

### 3. Changes Made
- `QA_REPORT.md` — Created full structured QA audit report with scorecard, 48-row feature table, P0/P1/P2 list, and leftover test-row cleanup SQL.
- `PROGRESS.md` — Prepended this brief reference entry.
- `src/`, `supabase/migrations/`, `public/`, and `.env.local` — **Unchanged.**

### 4. Commands & SQL Run
- `npx.cmd tsc --noEmit` (exit `0`), `npm.cmd test` (28/28 passed), `npm.cmd run build` (exit `0`).
- Read-only `git status` / `git log` / `Select-String` scans and read-only Supabase MCP queries + Advisors on `vqpmxrixtupfvyhntzag`.
- Optional cleanup SQL for the 1 leftover `QA-TestMed` deleted-medicine snapshot row in `public.dose_logs` is listed in `QA_REPORT.md`.

### 5. Still Open / Delegated to Team
- 5 items marked `Needs Human Check` in `QA_REPORT.md`: brand-new empty account start, Account A vs. B switch isolation, live Family Create/Join/Leave/Delete mutations, 2-tab live Realtime sync, and optional Leaked Password Protection Auth toggle.
- Optional P2 fixes: allow past years in `MedicineFormDialog.tsx` expiry dropdown, and delete unused `public/favicon.ico`.

## 2026-12-31 — Live Vercel Launch & Auth URL Configuration

### 1. Date & Task
- **Date:** 2026-12-31
- **Task:** Recorded live Vercel launch (`https://meditrack-sable.vercel.app`), verified git status and leftover favicon assets, and documented production details in `AGENTS.md` (docs-only update; no app code, SQL, or `.env.local` changes).

### 2. QA Pass / Fail Table
| Check | Status | Notes |
| --- | --- | --- |
| Live Vercel Deployment | Pass | Live at `https://meditrack-sable.vercel.app` (Vercel project `godidt/meditrack`, Hobby plan), wired to `MediTrack - asiaDB` (`vqpmxrixtupfvyhntzag`, `ap-south-1`). |
| Vercel Env Vars & Redeploy | Pass | `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY` added in Vercel Environment Variables (no secret key) and redeployed. |
| Supabase Auth URL Configuration | Pass | Site URL set to `https://meditrack-sable.vercel.app`; Redirect URLs set to `http://localhost:8080/**` and `https://meditrack-sable.vercel.app/**`. |
| Git Status & `.env.local` Hygiene | Pass | `main` is clean and up to date with `origin/main` (latest commit `c014004`). `.env.local` is not tracked and is ignored by `.gitignore`. |
| Leftover Lovable Icon Check | Warning | `src/routes/__root.tsx` uses `/favicon.svg` and MedMan OG/Twitter tags (no `og:image`, `twitter:site`, or `apple-touch-icon`). However, `public/favicon.ico` (20,373 bytes) is still sitting on disk. |

### 3. Changes Made
- `AGENTS.md` — Added a single line noting the live Vercel URL (`https://meditrack-sable.vercel.app`), Vercel project (`godidt/meditrack`, Hobby plan), and Vercel env vars (`VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLISHABLE_KEY`, no secret key).
- `PROGRESS.md` — Prepended this dated entry at the top.
- `src/lib/medman/`, `supabase/migrations/`, `public/`, and `.env.local` — **Unchanged.**

### 4. Commands & SQL Run
- `git status`, `git log -n 5 --oneline`, `git ls-files .env.local`, and `git check-ignore -v .env.local` (via GitHub Desktop's bundled `git.exe`).
- Inspected `public/`, `index.html` (not present), and `src/routes/__root.tsx` meta/icon tags.
- No SQL run; no code changed.

### 5. Still Open / Delegated to Team
- Commit and push the docs-only updates (`AGENTS.md`, `PROGRESS.md`) to GitHub `main` when ready.
- Optional: remove the unused leftover `public/favicon.ico` (20,373 bytes) in a future cleanup commit so browsers requesting `/favicon.ico` directly don't get the old icon instead of `public/favicon.svg`.

## 2026-12-30 — Fixed Family Member Detail Sheet Time Boundary (`Pending` vs. `Upcoming`)

### 1. Date & Task
- **Date:** 2026-12-30
- **Task:** Fixed duplicate appearance of future unlogged doses inside the Family Member Detail Sheet (`HomeFamilyCard.tsx` + `sync.ts`) using a strict minute-boundary split, refreshed `now` every 30s and on dialog open, added 4 boundary unit tests, and left the user's own Home tab and SQL migrations untouched.

### 2. QA Pass / Fail Table
| Check | Status | Notes |
| --- | --- | --- |
| Strict Minute Boundary (`11:00 PM` dose) | Pass | `10:59 PM` → Upcoming only; `11:00 PM` → Upcoming only; `11:01 PM` → Today's Status (`Pending`) only; `taken` at `10:14 PM` → Today's Status (`Taken`) only. |
| Empty Today's Status & Mini-Card Summary | Pass | Shows `"No completed or overdue doses yet today."` when doses remain later today; mini-card shows `"Next: 11:00 PM"` when nothing is logged/overdue, and switches to `"0/1 taken"` once overdue. |
| Typecheck (`npx.cmd tsc --noEmit`) | Pass | Exit code 0. |
| Tests (`npm.cmd test`) | Pass | 3 test files, **28/28 tests passed** (24 existing + 4 new boundary tests). |
| Production Build (`npm.cmd run build`) | Pass | Client, SSR, and Nitro built cleanly (exit code 0; minor non-blocking chunk/plugin warnings). |

### 3. Changes Made
- `src/lib/medman/sync.ts` — Added `timeToMinutes()`, `nowToMinutes()`, and `memberTodayStatusDoses()` (strictly logged doses + unlogged doses with `nowMinutes > scheduledMinutes`, plus deleted/paused logged snapshots); updated `memberUpcomingDoses()` to only include today's unlogged doses with `nowMinutes <= scheduledMinutes` (then tomorrow); updated `memberStatusSummary()` so overdue unlogged doses are not labeled `"Next: ..."`.
- `src/components/medman/HomeFamilyCard.tsx` — **Before:** Listed all of today's unlogged doses as `Pending` in Today's Status *and* in Upcoming. **After:** Uses `memberTodayStatusDoses()` and `memberUpcomingDoses()`, shows `"No completed or overdue doses yet today."` when only future doses exist today, ticks `now` every 30 seconds (cleaned up on unmount), and refreshes `now` when a member detail sheet opens.
- `src/test/member-dose-boundary.test.ts` — Created 4 unit tests covering `10:59 PM`, `11:00 PM`, `11:01 PM`, and `taken` at `10:14 PM`.
- `HomeTab.tsx` and `supabase/migrations/*.sql` — **Unchanged.**
- `PROGRESS.md` — Prepended this dated entry at the top.

### 4. Commands & SQL Run
- No SQL changes.
- `npx.cmd tsc --noEmit`: exit 0.
- `npm.cmd test`: 3 passed (28/28 tests).
- `npm.cmd run build`: exit 0.

### 5. Still Open / Delegated to Team
- Refresh `http://localhost:8080/` and verify another member's detail sheet shows future doses only in **Next 3 Upcoming Doses**, moves them to **Today's Status** as `Pending` 1 minute after scheduled time, and moves them immediately when marked `Taken`/`Skipped`.

## 2026-12-30 — Completed Switchover to Mumbai (`MediTrack - asiaDB`)

### 1. Date & Task
- **Date:** 2026-12-30
- **Task:** Completed manual switchover from Ireland (`knxgyrqnaeogthfbfotx`, `eu-west-1`) to **`MediTrack - asiaDB`** (`vqpmxrixtupfvyhntzag`, `ap-south-1` / Mumbai), verified zero leftover Ireland refs or hardcoded keys in `src/`, and updated `AGENTS.md`. No app code or migration files were modified.

### 2. QA Pass / Fail Table
| Check | Status | Notes |
| --- | --- | --- |
| Repo scan for `knxgyrqnaeogthfbfotx`, `eu-west-1`, `Ireland`, `supabase.co`, `sb_publishable_`, `sb_secret_` | Pass | Zero matches in `src/` or `supabase/migrations/`. Only historical notes in `PROGRESS.md` and rule text in `AGENTS.md`. |
| `.env.example` & `.gitignore` | Pass | `.env.example` still has empty placeholders; `.gitignore` still ignores `.env`, `.env.local`, `.env.production`, and `supabase/functions/.env`. |
| Dev server & Auth switchover | Pass | `.env.local` updated to `MediTrack - asiaDB`, dev server restarted on `http://localhost:8080/`, Auth URL Configuration & email test checked, and login verified working. |

### 3. Changes Made
- `AGENTS.md` — **Before:** Referenced `MediTrack` generically. **After:** Explicitly designates **`MediTrack - asiaDB`** (`vqpmxrixtupfvyhntzag`, `ap-south-1` / Mumbai) as the active Supabase project and warns never to target the old Ireland project (`knxgyrqnaeogthfbfotx`, `eu-west-1`).
- `PROGRESS.md` — Prepended this dated entry at the top.
- `src/` and `supabase/migrations/` — **Unchanged.**

### 4. Commands & SQL Run
- PowerShell `Select-String` repo scan (excluding `node_modules`, `.git`, `dist`, `.output`, `.nitro`, `.tanstack`, `.wrangler`, and `.env.local`).
- No SQL run; rebuild skipped since no code files changed.

### 5. Still Open / Delegated to Team
- Keep using `MediTrack - asiaDB` (`vqpmxrixtupfvyhntzag`, `ap-south-1`) for all future migrations, MCP checks, and deployment env vars.
- Old Ireland `MediTrack` project (`knxgyrqnaeogthfbfotx`) can be paused or archived once you no longer need it for reference.

## 2026-12-30 — Initialized Mumbai Supabase Project (`MediTrack - asiaDB`)

### 1. Date & Task
- **Date:** 2026-12-30
- **Task:** Ran `001_medman_init.sql`, `002_leave_delete_household.sql`, and `003_medman_sync_and_realtime.sql` in order on the new Mumbai (`ap-south-1`) Supabase project `MediTrack - asiaDB` (`vqpmxrixtupfvyhntzag`), leaving the old Ireland project and migration files untouched, then verified tables, RPCs, Realtime, and Advisors.

### 2. QA Pass / Fail Table
| Check | Status | Notes |
| --- | --- | --- |
| Migration Order (`001` → `002` → `003`) | Pass | All 3 executed cleanly on `MediTrack - asiaDB` (`ap-south-1`, Postgres 17.12). Files unmodified; old Ireland project untouched. |
| 5 Tables & RLS Enabled | Pass | `profiles`, `households`, `household_members`, `medicines`, `dose_logs` all exist with `rls_enabled = true` and 4 policies each. |
| 4 RPCs & Least-Privilege Grants | Pass | `create_household`, `join_household_by_code`, `delete_household`, `leave_household` all exist (`SECURITY DEFINER`, `search_path=""`, `anon=false`, `public=false`, `authenticated=true`). `is_household_member`, `handle_new_user`, and `set_medicines_updated_at` also verified. |
| `supabase_realtime` Publication | Pass | All 4 tables (`dose_logs`, `household_members`, `households`, `medicines`) are present. |
| Security Advisor | Warning | 0 red/critical errors. 1 expected warning: `authenticated_security_definer_function_executable` (5 intentional hardened RPC/RLS-helper functions). |
| Performance Advisor | Pass (Info) | 0 errors, 0 warnings, 0 unindexed foreign keys. Only 9 `INFO` unused-index notices (expected on a brand-new empty DB). |

### 3. Changes Made
- Live Supabase database **`MediTrack - asiaDB`** (`ap-south-1` / Mumbai) — **Before:** Fresh empty project. **After:** Full Stage 1 + Stage 2 schema, RLS policies, triggers, 4 family RPCs, covering indexes, and 4-table `supabase_realtime` publication live.
- Old Ireland `MediTrack` project and `supabase/migrations/*.sql` files — **Unchanged.**
- `PROGRESS.md` — Prepended this dated entry at the top.

### 4. Commands & SQL Run
- Executed unmodified SQL via Supabase MCP `execute_sql` on `vqpmxrixtupfvyhntzag` in exact order:
  1. `supabase/migrations/001_medman_init.sql`
  2. `supabase/migrations/002_leave_delete_household.sql`
  3. `supabase/migrations/003_medman_sync_and_realtime.sql`
- Verified tables, functions/grants, `supabase_realtime` publication, and ran `get_advisors` (`security` and `performance`).

### 5. Still Open / Delegated to Team
- Point `.env.local` (and any hosting/deployment env vars) to `MediTrack - asiaDB`'s `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY` (`sb_publishable_...` only), then restart the dev server (`npm.cmd run dev`) so the app connects to Mumbai instead of Ireland.
- Create/sign into fresh test accounts on `MediTrack - asiaDB` (or backfill `public.profiles` if any auth users already existed before running `001`).

## 2026-12-27 — Dose History UI Layout Polish

### 1. Date & Task
- **Date:** 2026-12-27
- **Task:** UI-only layout polish to `HistoryDialog.tsx` — consistent 2-line day card headers and softly indented border-left block for dose rows and empty states (no data logic, `calc.ts`, `sync.ts`, or Supabase changes).

### 2. QA Pass / Fail Table
| Check | Status | Notes |
| --- | --- | --- |
| 2-Line Day Header Alignment | Pass | Line 1 shows bold day label + muted short date; Line 2 shows `X taken · Y skipped` with `whitespace-nowrap` directly underneath for all 3 cards (`Today`, `Yesterday`, `2 Days Ago`). |
| Indented Dose Rows & Badges | Pass | Wrapped dose rows and empty-state text in `ml-1.5 mt-2.5 border-l-2 border-border/70 pl-3` with subtle `divide-y divide-border/60`. Existing `DoseLogRow` already enforces `min-w-0` left column and `whitespace-nowrap` badge on the right. |
| Typecheck (`npx.cmd tsc --noEmit`) | Pass | Exit code 0. |
| Tests (`npm.cmd test`) | Pass | 2 test files, 24/24 tests passed. |
| Production Build (`npm.cmd run build`) | Pass | Client, SSR, and Nitro built cleanly (exit code 0; minor non-blocking chunk/plugin warnings). |

### 3. Changes Made
- `src/components/medman/HistoryDialog.tsx` — **Before:** `X taken · Y skipped` floated beside the day label (wrapping inconsistently for `2 Days Ago`) and rows sat flush inside the card. **After:** Predictable 2-line header (`header.space-y-0.5` with `whitespace-nowrap` summary) and indented left-bordered container (`ml-1.5 mt-2.5 border-l-2 border-border/70 pl-3`) for both dose rows and empty-state lines.
- `PROGRESS.md` — Prepended this dated entry at the top.

### 4. Commands & SQL Run
- No SQL changes.
- `npx.cmd tsc --noEmit`: exit 0.
- `npm.cmd test`: 2 passed (24/24 tests).
- `npm.cmd run build`: exit 0.

### 5. Still Open / Delegated to Team
- Refresh `http://localhost:8080/` and visually check **≡ → Dose History** on a narrow phone width to confirm clean 2-line headers and left-border indentation.

## 2026-12-27 — Dose History Updated to Today & Past 2 Days

### 1. Date & Task
- **Date:** 2026-12-27
- **Task:** Updated `≡ → Dose History` to show strictly **Today**, **Yesterday**, and **2 Days Ago** (including deleted medicines logged today via snapshot name/strength), updated the Supabase query range to 3 days, updated the menu subtitle to `"Today & past 2 days"`, and added a unit test without breaking existing `historyDays` tests or `HomeFamilyCard`.

### 2. QA Pass / Fail Table
| Check | Status | Notes |
| --- | --- | --- |
| `recentHistoryDays` & Existing `historyDays` | Pass | Kept `historyDays()` intact for older tests and `HomeFamilyCard`; added `recentHistoryDays()` (`Today`, `Yesterday`, `2 Days Ago`). |
| `HistoryDialog` & `HomeMenu` UI | Pass | Shows Today first (with `"No doses logged yet today."` when empty), Yesterday, and 2 Days Ago; drops 3 Days Ago; menu subtitle reads `"Today & past 2 days"`. |
| Supabase Query Range (`sync.ts`) | Pass | Updated `earliestDate` from `dayKeyAgo(3)` to `dayKeyAgo(2)` (strictly 3 `dose_date` values). |
| Typecheck (`npx.cmd tsc --noEmit`) | Pass | Exit code 0. |
| Tests (`npm.cmd test`) | Pass | 2 test files, **24/24 tests passed** (23 existing + 1 new test for deleted medicine logged today & 3-days-ago exclusion). |
| Production Build (`npm.cmd run build`) | Pass | Client, SSR, and Nitro built cleanly (exit code 0; minor non-blocking chunk/plugin warnings). |

### 3. Changes Made
- `src/lib/medman/calc.ts` — Extracted shared `buildHistoryDay()` helper, kept `historyDays()` unchanged for existing callers/tests, and added `recentHistoryDays()` returning `Today`, `Yesterday`, and `2 Days Ago`.
- `src/lib/medman/sync.ts` — **Before:** Queried `dose_logs` starting at `dayKeyAgo(3)` (4 dates). **After:** Queries `dayKeyAgo(2)` (strictly `today`, `yesterday`, and `2 days ago`).
- `src/components/medman/HistoryDialog.tsx` — **Before:** Used `historyDays()` (previous 3 days only). **After:** Uses `recentHistoryDays()`, updates heading/description, and shows `"No doses logged yet today."` when Today has no logs.
- `src/components/medman/HomeMenu.tsx` — **Before:** `"Past 3 days"`. **After:** `"Today & past 2 days"`.
- `src/test/medman-calc.test.ts` — Added 1 test verifying a deleted medicine taken today shows under `Today` in `recentHistoryDays()` and logs from 3 days ago are excluded.
- `src/components/medman/HomeFamilyCard.tsx` and `src/lib/medman/sample-data.ts` — **Unchanged.**
- `PROGRESS.md` — Prepended this dated entry at the top.

### 4. Commands & SQL Run
- No SQL changes.
- `npx.cmd tsc --noEmit`: exit 0.
- `npm.cmd test`: 2 passed (24/24 tests).
- `npm.cmd run build`: exit 0.

### 5. Still Open / Delegated to Team
- Refresh `http://localhost:8080/` and verify `≡ → Dose History` shows **Today**, **Yesterday**, and **2 Days Ago** in both Demo Mode and a signed-in account (including deleting a medicine taken earlier today).

## 2026-12-27 — Stage 2: Live Supabase Sync, Strict Account Isolation & Realtime Family Strip

### 1. Date & Task
- **Date:** 2026-12-27
- **Task:** Completed Stage 2 (Phase 2 Step 2): created & applied `003_medman_sync_and_realtime.sql` on live `MediTrack`, wired signed-in medicines, stock, Take/Skip/Undo, 3-day Dose History, and tappable `HomeFamilyCard` member cards/sheets to Supabase Postgres with Realtime sync, while keeping Demo Mode strictly isolated on `localStorage`.

### 2. QA Pass / Fail Table
| Check | Status | Notes |
| --- | --- | --- |
| Migration `003_medman_sync_and_realtime.sql` on `MediTrack` | Pass | Clean RLS policies recreated on `medicines` & `dose_logs`, added `dose_logs(user_id)`, `dose_logs(household_id)`, `dose_logs(medicine_id)`, and `households(created_by)` indexes, enabled `supabase_realtime` on all 4 tables, ended with `notify pgrst, 'reload schema';`. `001` & `002` left untouched. |
| Security Advisor | Warning | 0 red/critical errors. 2 expected warnings: `authenticated_security_definer_function_executable` (5 intentional RPC/helper functions) and `auth_leaked_password_protection` (Auth toggle). |
| Performance Advisor | Pass (Info) | **`unindexed_foreign_keys` cleared (0 findings).** 4 `INFO` unused-index notices only (normal for the 4 brand-new indexes). |
| Secret Scan (`src/`) | Pass | `ZERO_SECRETS` (no `sb_secret_`, `service_role`, or server secrets in client code). |
| Typecheck (`npx.cmd tsc --noEmit`) | Pass | Exit code 0. |
| Tests (`npm.cmd test`) | Pass | 2 test files, 23/23 tests passed (no tests needed updates). |
| Production Build (`npm.cmd run build`) | Pass | Client, SSR, and Nitro built cleanly (exit code 0; minor non-blocking chunk/plugin warnings). |

### 3. Changes Made
- `supabase/migrations/003_medman_sync_and_realtime.sql` — Created and executed on live `MediTrack`: idempotent RLS policies, missing FK covering indexes, `supabase_realtime` publication membership for `medicines`, `dose_logs`, `household_members`, and `households`, plus `notify pgrst, 'reload schema';`.
- `src/lib/medman/sync.ts` — Created Supabase data adapter mapping camelCase ↔ snake_case, handling deleted-medicine snapshots (`deleted-<logId>` in `doseNames`), `backfillHouseholdId()`, `fetchUserSyncSnapshot()`, CRUD/Take/Skip/Undo/Restock/TakeOne helpers, `seedSampleMedicinesForUser()`, `memberStatusSummary()`, and `memberUpcomingDoses()`.
- `src/lib/medman/store.tsx` — **Before:** Single `localStorage` store for all users. **After:** Strict Demo Mode (`localStorage` only) vs. Signed-In Mode (Supabase Postgres only), instant in-memory wipe on sign-out or `user.id` switch, double-tap guards on Take/Skip/Undo, rollback on failed Take stock update, `formatSupabaseError()` reporting, `backfillHouseholdId` on load, Realtime `postgres_changes` channel (4 tables, debounced re-fetch without trusting filtered `DELETE` payloads), and `focus`/`visibilitychange` refetch with full cleanup.
- `src/components/medman/FamilyCircleSection.tsx` — Calls `backfillHouseholdId()` right after `create_household` / `join_household_by_code` succeeds so existing rows are linked immediately.
- `src/components/medman/HomeFamilyCard.tsx` — **Before:** Static `"Linked"` and placeholder empty detail sheet. **After:** Reads live `memberSnapshots` from `useMedStore()`, displays real concise statuses (`"2/3 taken"`, `"Next: 8:00 AM"`, `"No meds yet"`, green check when all taken), and populates **Today's Status**, **Next 3 Upcoming Doses**, and **Yesterday's Log** with real Supabase rows (keeps `(You)` excluded, Waiting/Invite row, and `Family: <name>` subtitle).
- `src/components/medman/SettingsDialog.tsx` — Shows **Reset Demo Data** only in Demo Mode; when signed in, shows **Add Sample Medicines (To My Account)** (inserts the 4 starter meds strictly into that user's Supabase rows, skipping safely if they already have medicines).
- `src/components/medman/HomeTab.tsx`, `ScheduleTab.tsx`, `StockTab.tsx` — Added cloud loading states, real error banners (with Retry on Home), and friendly empty states with **+ Add Medicine** for brand-new accounts.
- `PROGRESS.md` — Prepended this dated entry at the top.

### 4. Commands & SQL Run
- Executed `003_medman_sync_and_realtime.sql` on live `MediTrack` via Supabase MCP `execute_sql`; verified all 4 tables in `supabase_realtime` publication.
- Re-ran Supabase MCP `get_advisors` (`security` and `performance`).
- PowerShell secret scan on `src/`: `ZERO_SECRETS`.
- `npx.cmd tsc --noEmit`: exit 0.
- `npm.cmd test`: 2 passed (23/23 tests).
- `npm.cmd run build`: exit 0.

### 5. Still Open / Delegated to Team
- Run manual two-account live test at `http://localhost:8080/` (using two browsers or normal + incognito window):
  - Demo Mode isolation, Account A vs. Account B isolation, Add Sample Medicines, Add/Edit/Duplicate-Merge/Pause/Delete, Restock, Cabinet Take 1, Take/Skip/Undo, 3-day Dose History (including deleted medicine snapshot), and live Realtime Family syncing (join, dose logged, leave, delete).
- Optional: enable **Leaked Password Protection** in Supabase Auth settings.

## 2026-12-27 — Stage 1 Wrap-Up: Hide `(You)` on Home Strip, MedMan Favicon/Meta & Advisor Check

### 1. Date & Task
- **Date:** 2026-12-27
- **Task:** Hid the signed-in user from the Home horizontal Family strip (adding a waiting-for-members Invite row and `Family: <name>` subtitle), replaced the Lovable favicon/meta tags with MedMan branding, ran read-only Supabase Security & Performance Advisors, and verified typecheck/tests/build (no DB changes, no `medicines`/`dose_logs` migration).

### 2. QA Pass / Fail Table
| Check | Status | Notes |
| --- | --- | --- |
| Home Family Strip Filter | Pass | Filters out `member.user_id === user.id` on Home; shows `"Family · <name> — Waiting for members to join · Invite"` row when no other members exist; member detail sheet subtitle reads `Family: <name>`. `FamilyCircleDialog` / `FamilyCircleSection` still list all members including `(You)`. |
| MedMan Favicon & Meta Tags | Pass | Added `public/favicon.svg` (white pill in `#0D9488` teal rounded square), updated `__root.tsx` favicon link, changed `author` to `MedMan`, removed `@Lovable` `twitter:site`, and added MedMan Twitter title/description. Left `src/lib/lovable-error-reporting.ts` intact (actively imported by `__root.tsx` error boundary). |
| Read-only Supabase Advisors (`MediTrack`) | Warning | 0 red/critical errors. Security: 2 expected warnings (`authenticated_security_definer_function_executable` for 5 intentional RPC/helper functions; `auth_leaked_password_protection` Auth toggle). Performance: 0 warnings/errors (`INFO` only: 2 unindexed FKs, and only 2 unused indexes left — `idx_dose_logs_user_id_date` and `idx_medicines_user_id`). |
| Typecheck (`npx.cmd tsc --noEmit`) | Pass | Exit code 0. |
| Tests (`npm.cmd test`) | Pass | 2 test files, 23/23 tests passed. |
| Production Build (`npm.cmd run build`) | Pass | Client, SSR, and Nitro built cleanly (exit code 0; minor non-blocking chunk/plugin warnings). |

### 3. Changes Made
- `src/components/medman/HomeFamilyCard.tsx` — **Before:** Showed `(You)` inside the Home horizontal strip and rendered just `<name>` as the member detail subtitle. **After:** Filters out the signed-in user; renders a single-row Invite prompt (`"Family · <name> — Waiting for members to join · Invite"`) when no other members exist; updates member detail sheet subtitle to `Family: <name>`.
- `public/favicon.svg` — Created new MedMan teal (`#0D9488`) rounded-square SVG favicon with a white capsule.
- `src/routes/__root.tsx` — **Before:** Referenced `/favicon.ico`, `author: "Lovable"`, `twitter:site: "@Lovable"`. **After:** References `/favicon.svg`, `author: "MedMan"`, and MedMan Twitter summary tags (no Lovable tags).
- `PROGRESS.md` — Prepended this dated entry at the top.
- `supabase/migrations/001_medman_init.sql`, `supabase/migrations/002_leave_delete_household.sql`, and live `MediTrack` DB — **Not modified.**

### 4. Commands & SQL Run
- Read-only Supabase MCP `get_advisors` (`security` and `performance`) on `MediTrack` (`eu-west-1`).
- No SQL run.
- `npx.cmd tsc --noEmit`: exit 0.
- `npm.cmd test`: 2 passed (23/23 tests).
- `npm.cmd run build`: exit 0.

### 5. Still Open / Delegated to Team
- Refresh `http://localhost:8080/` and verify:
  - Browser tab shows the new teal MedMan pill favicon.
  - Signed-in Home Family strip hides `(You)` (and shows the Invite row when alone in a circle), while `≡ → Family Circle` still lists all members including `(You)` with role badges.
  - Tapping another member's card shows `Family: <name>`.
- `src/lib/lovable-error-reporting.ts` is still used by `__root.tsx`'s `ErrorComponent` (harmless no-op outside Lovable preview); left untouched.
- Ready to begin **Stage 2** (`003_medman_sync_and_realtime.sql` + migrating `medicines`/`dose_logs` to Supabase).

## 2026-12-27 — Moved Family Circle to `≡` Menu & Added Horizontal Real Family Strip

### 1. Date & Task
- **Date:** 2026-12-27
- **Task:** Left `001_medman_init.sql` and live `002_leave_delete_household.sql` untouched, moved Family Circle out of Settings into its own `≡` menu dialog (`FamilyCircleDialog.tsx`), and replaced the Home vertical family card with a horizontally scrollable strip of real member mini-cards + honest empty member detail sheets (zero mock `Mom`/`Dad` data; `medicines`/`dose_logs` still on `localStorage`).

### 2. QA Pass / Fail Table
| Check | Status | Notes |
| --- | --- | --- |
| Migrations `001` & `002` | Pass | Both already exist and are live on `MediTrack` (`delete_household` & `leave_household` already verified). Left untouched; no new advisor re-run needed. |
| Bottom Navigation Bar | Pass | Kept strictly at 3 tabs (`Home`, `Schedule`, `Stock`). |
| `≡` Menu & Dialog Separation | Pass | 3 separate items (`Dose History`, `Family Circle`, `Settings`). All Family Circle controls moved out of `SettingsDialog.tsx` into `FamilyCircleDialog.tsx`. |
| Mock `Mom`/`Dad` Scan (`src/`) | Pass | `ZERO_MATCHES` for `Mom`, `Dad`, `FamilyStrip`, `Family (Demo)`, and fake family medicines in `src/`. |
| Typecheck (`npx.cmd tsc --noEmit`) | Pass | Exit code 0. |
| Tests (`npm.cmd test`) | Pass | 2 test files, 23/23 tests passed. No tests needed updates. |
| Production Build (`npm.cmd run build`) | Pass | Client, SSR, and Nitro built cleanly (exit code 0; minor non-blocking chunk/plugin warnings). |

### 3. Changes Made
- `src/components/medman/FamilyCircleDialog.tsx` — Created dedicated dialog for Family Circle: shows a sign-in prompt in Demo Mode / signed-out state, and renders `FamilyCircleSection` when signed in (Create/Join, copyable invite code, role badges, Delete/Leave with confirmation modal, `formatSupabaseError()`).
- `src/components/medman/HomeMenu.tsx` — **Before:** 2 menu items (`Dose History`, `Settings`). **After:** 3 menu items (`Dose History`, `Family Circle`, `Settings`) with the exact icons/subtexts, each opening its own dialog; supports optional controlled `familyOpen` / `onFamilyOpenChange`.
- `src/components/medman/SettingsDialog.tsx` — **Before:** Included `FamilyCircleSection`. **After:** Contains only **Account status** (Signed in email vs. Demo Mode + Sign In / Sign Out) and **Local Demo Data** (`Reset Demo Data` with subtitle clarifying it affects only local browser sample data, not Supabase accounts or Family Circles).
- `src/components/medman/HomeFamilyCard.tsx` — **Before:** Vertical member list card. **After:** Hidden in Demo Mode; single-row clickable strip opening `FamilyCircleDialog` when signed in with no household; collapsible **horizontally scrollable strip of mini-cards** (`scrollbar-none`, avatar initial, display name + `(You)` tag, `"Linked"`, chevron) when linked, where tapping any card opens a member detail dialog with **Today's Status**, **Next 3 Upcoming Doses**, and **Yesterday's Log** showing `"Live dose history and schedule will appear here once medicine syncing is enabled."`.
- `src/components/medman/HomeTab.tsx` — Wired `familyOpen` state to `<HomeMenu />` and `<HomeFamilyCard onOpenFamily={() => setFamilyOpen(true)} />`.
- `PROGRESS.md` — Prepended this dated entry at the top.

### 4. Commands & SQL Run
- No SQL run this round (`001_medman_init.sql` and `002_leave_delete_household.sql` were already applied and verified live on `MediTrack` earlier today).
- PowerShell `Select-String` scan on `src/`: `ZERO_MATCHES` for mock `Mom`/`Dad` strings.
- `npx.cmd tsc --noEmit`: exit 0.
- `npm.cmd test`: 2 passed (23/23 tests).
- `npm.cmd run build`: exit 0.

### 5. Still Open / Delegated to Team
- Manually test at `http://localhost:8080/`:
  - Open `≡` menu and verify **Dose History**, **Family Circle**, and **Settings** open their own clean dialogs (no Family Circle UI left in Settings).
  - **Demo Mode:** confirm Home shows no Family strip, and **≡ → Family Circle** shows the sign-in prompt with a working Sign In button.
  - **Signed in, no family:** confirm the single-row strip on Home opens **Family Circle** directly.
  - **Signed in, linked:** confirm the horizontal mini-card strip scrolls cleanly without crowding today's doses, and tapping a member card opens the 3-section detail sheet with honest empty placeholders.
- Next step: migrate `medicines` and `dose_logs` from `localStorage` to Supabase once these flows look good.

## 2026-12-27 — Added Delete/Leave Family RPCs & UI + Removed Mock Mom/Dad Data

### 1. Date & Task
- **Date:** 2026-12-27
- **Task:** Added `delete_household` & `leave_household` RPCs (`002_leave_delete_household.sql`) on live `MediTrack`, added owner/member Delete & Leave confirmation modals in Settings, clarified Reset Demo Data scope, and completely removed mock `Mom`/`Dad` demo family data from the Home tab (keeping `medicines` and `dose_logs` on `localStorage`).

### 2. QA Pass / Fail Table
| Check | Status | Notes |
| --- | --- | --- |
| Migration `002_leave_delete_household.sql` on `MediTrack` | Pass | Created `delete_household(uuid)` and `leave_household(uuid)` (`SECURITY DEFINER`, `search_path=""`, `anon=false`, `public=false`, `authenticated=true`), ended with `notify pgrst, 'reload schema';`. `001_medman_init.sql` left untouched. |
| Security & Performance Advisors | Warning | 0 critical/red errors. Security: 2 expected warnings (`authenticated_security_definer_function_executable` now lists 5 intentional functions including `delete_household` & `leave_household`; `auth_leaked_password_protection` Auth toggle). Performance: 0 warnings/errors (`INFO` only: 2 unindexed FKs, 4 unused indexes — `idx_household_members_user_id` is now actively used). |
| Mock `Mom`/`Dad` Scan (`src/`) | Pass | `FamilyStrip.tsx` deleted; `ZERO_MATCHES` for `Mom`, `Dad`, `FamilyStrip`, `Family (Demo)`, and fake family medicines in `src/`. (`medman-calc.test.ts:115` keeps `"Thyronorm 50 mcg"` solely to test `splitNameStrength`.) |
| Typecheck (`npx.cmd tsc --noEmit`) | Pass | Exit code 0. |
| Tests (`npm.cmd test`) | Pass | 2 test files, 23/23 tests passed. No tests needed updates. |
| Production Build (`npm.cmd run build`) | Pass | Client, SSR, and Nitro built cleanly (exit code 0; minor non-blocking chunk/plugin warnings). |

### 3. Changes Made
- `supabase/migrations/002_leave_delete_household.sql` — Created new idempotent migration adding `public.delete_household(target_household_id uuid)` and `public.leave_household(target_household_id uuid)` with row locking (`FOR UPDATE`), strict `auth.uid()`/role checks, safe unlinking of `medicines`/`dose_logs`, auto-delete when sole owner leaves, least-privilege grants, and `notify pgrst, 'reload schema';`. Also executed on live `MediTrack` via Supabase MCP.
- `src/lib/medman/family.ts` — Created shared helper module with `HouseholdRow`, `HouseholdMemberRow`, `LinkedHousehold`, `formatSupabaseError()`, `fetchLinkedHouseholds()`, and SSR-safe `notifyFamilyChanged()` / `subscribeFamilyChanged()`.
- `src/components/medman/FamilyCircleSection.tsx` — **Before:** No delete/leave controls. **After:** Uses shared helpers from `family.ts`; adds destructive **Delete Family** button (for owners) and **Leave Family** button (for members) with in-app `AlertDialog` confirmation modals, toast feedback, live refresh, and `formatSupabaseError()` error reporting.
- `src/components/medman/SettingsDialog.tsx` — **Before:** Generic Reset Demo Data subtitle. **After:** Clarifies that **Reset Demo Data** resets only local sample medicines/history in this browser and does not affect Supabase accounts or Family Circles.
- `src/components/medman/HomeMenu.tsx` — Added optional controlled `settingsOpen` / `onSettingsOpenChange` props so the Home prompt card can open Settings directly.
- `src/components/medman/HomeFamilyCard.tsx` — Created replacement for `FamilyStrip.tsx`: hidden in Demo Mode, shows real linked `household_members` with role badges and `"Live dose syncing coming soon"` when signed in and linked, or a compact `"No family linked — set up Family Circle in ≡ → Settings"` card with a **Settings** button when signed in with no household.
- `src/components/medman/HomeTab.tsx` — Replaced `<FamilyStrip />` with `<HomeFamilyCard onOpenSettings={() => setSettingsOpen(true)} />` and wired `settingsOpen` to `<HomeMenu />`.
- `src/components/medman/FamilyStrip.tsx` — **Deleted** (removed all hardcoded `Mom`/`Dad` mock data, fake logs, and `Family (Demo)` strip).
- `PROGRESS.md` — Prepended this dated entry at the top.

### 4. Commands & SQL Run
- Executed `002_leave_delete_household.sql` on live `MediTrack` via Supabase MCP `execute_sql` (succeeded; verified `delete_household` and `leave_household` privileges).
- `npx.cmd tsc --noEmit`: exit 0.
- `npm.cmd test`: 2 passed (23/23 tests).
- `npm.cmd run build`: exit 0.
- PowerShell `Select-String` scan on `src/`: `ZERO_MATCHES` for mock Mom/Dad strings.

### 5. Still Open / Delegated to Team
- Manually test at `http://localhost:8080/`:
  - **Demo Mode:** confirm Home shows no Family strip at all, while sample medicines (Metformin, Telma, Augmentin, Dolo) and 3-day Dose History still work.
  - **Signed in, no family:** confirm compact prompt card appears on Home and its **Settings** button opens Settings.
  - **Signed in, owner & member:** test **Create Family**, **Join Family** (2nd account), **Leave Family** (member), sole-owner **Leave Family** block when another member remains, and **Delete Family** (owner) — confirm Home Family card updates live and refreshes cleanly back to Create/Join.
- Reminder: `supabase/migrations/002_leave_delete_household.sql` was added locally and executed via MCP directly; if syncing schema changes through Lovable later, share this file with Lovable so its migration state stays aligned.
- Optional: enable **Leaked Password Protection** in Supabase Auth settings.
- Next phase: migrate `medicines` and `dose_logs` from `localStorage` to Supabase after Delete/Leave Family are confirmed working.

## 2026-12-27 — Applied `001_medman_init.sql`, Profile Backfill & Verified Advisors on `MediTrack`

### 1. Date & Task
- **Date:** 2026-12-27
- **Task:** Ran `supabase/migrations/001_medman_init.sql`, the `auth.users -> public.profiles` backfill, and `notify pgrst, 'reload schema';` on live Supabase project `MediTrack` (`eu-west-1` / Ireland), then verified tables, RLS, RPCs, and advisors.

### 2. QA Pass / Fail Table
| Check | Status | Notes |
| --- | --- | --- |
| Run `001_medman_init.sql` via Supabase MCP | Pass | Executed cleanly on `MediTrack` (`eu-west-1`, Postgres 17.12). |
| `auth.users -> public.profiles` backfill + `NOTIFY` | Pass | 3 existing users backfilled into `public.profiles`; `notify pgrst, 'reload schema';` succeeded. |
| 5 Tables & RLS Enabled | Pass | `profiles` (3 rows), `households`, `household_members`, `medicines`, `dose_logs` all exist with `rls_enabled = true` and 4 policies each. |
| RPC Functions & Grants | Pass | `create_household(household_name text)` and `join_household_by_code(code text)` exist (`SECURITY DEFINER`, `search_path=""`, `anon=false`, `public=false`, `authenticated=true`). `is_household_member(hid uuid)` and `handle_new_user()` also verified. |
| Security Advisor | Warning | 0 critical/red errors. 2 expected/known warnings: `auth_leaked_password_protection` (Auth toggle) and `authenticated_security_definer_function_executable` (3 intentional RPC/RLS-helper functions, already hardened). |
| Performance Advisor | Pass (Info) | 0 errors/warnings. Only INFO notices: 2 unindexed FKs (`dose_logs.medicine_id`, `households.created_by`) and 5 unused indexes (normal for newly created empty tables). |

### 3. Changes Made
- Live Supabase database (`MediTrack` / Ireland) — **Before:** `public` schema had 0 tables, 0 functions, 0 policies. **After:** All 5 MedMan tables (RLS enabled, 4 policies each), triggers, helper functions, and both family RPCs are live, with 3 existing users backfilled into `public.profiles`.
- `PROGRESS.md` — Prepended this dated entry at the top.

### 4. Commands & SQL Run
- Executed `supabase/migrations/001_medman_init.sql` via Supabase MCP `execute_sql`.
- Executed backfill & schema reload via Supabase MCP `execute_sql`:
  ```sql
  insert into public.profiles (id, display_name)
  select u.id, nullif(trim(coalesce(u.raw_user_meta_data ->> 'display_name', '')), '')
  from auth.users as u
  on conflict (id) do nothing;

  notify pgrst, 'reload schema';
  ```
  Result: `backfilled_profiles_count = 3`.
- Optional future index SQL (no rush while tables are small):
  ```sql
  create index if not exists idx_dose_logs_medicine_id on public.dose_logs (medicine_id);
  create index if not exists idx_households_created_by on public.households (created_by);
  ```

### 5. Still Open / Delegated to Team
- Test **Create Family** and **Join Family** live at `http://localhost:8080/` (signed in, `≡` → **Settings** → **Family Circle**), ideally across two accounts.
- Optional: enable **Leaked Password Protection** in Supabase Dashboard → Authentication → Password settings.
- Optional: add covering indexes on `dose_logs(medicine_id)` and `households(created_by)` later when traffic grows.
- Keep `medicines` and `dose_logs` on `localStorage` until **Create Family** and **Join Family** are confirmed working end-to-end.

## 2026-12-23 — Full Automated QA Pass & "Create Family" Diagnosis

### 1. Date & Task
- **Date:** 2026-12-23
- **Task:** Full automated QA pass (tests/build, security & git hygiene, `create_household` audit & error-box fix, browser smoke test, and live Supabase inspection) without migrating `medicines` or `dose_logs`.

### 2. QA Pass / Fail Table
| Check | Status | Notes |
| --- | --- | --- |
| Tests (`npm.cmd test`) | Pass | 2 test files, 23/23 tests passed (re-ran after edit). |
| Typecheck (`npx.cmd tsc --noEmit`) | Pass | Exit code 0 after editing `FamilyCircleSection.tsx`. |
| Production Build (`npm.cmd run build`) | Pass | Client, SSR, and Nitro built cleanly (exit code 0; minor chunk-size and plugin warnings only). |
| `.gitignore` & Env File Hygiene | Pass | `.env`, `.env.local`, `.env.production`, and `supabase/functions/.env` are all ignored via `git check-ignore -v`. Only `.env.example` and `.env.local` exist on disk. |
| Secret Scan & SSR Safety (`src/`) | Pass | No `sb_secret_`, `service_role`, or secret `VITE_` vars found. `window`/`localStorage` are either guarded with `typeof window !== "undefined"` or inside `useEffect`/click handlers. |
| `001_medman_init.sql` vs Frontend RPC Match | Pass | Parameter names (`household_name`, `code`), return type (`public.households`), `set search_path = ''`, schema qualification (`pg_catalog.random()`), `auth.uid()` checks, and `grant execute` to `authenticated` all match. |
| Family Circle Error Display Fix | Pass | Fixed plain-object Supabase error handling in `FamilyCircleSection.tsx` so `[CODE] message — hint` is shown instead of generic `"Could not create family."`. |
| Browser Smoke Test (Demo Mode) | Pass | Home, Schedule, Stock (Active Meds + Home Cabinet), `≡` menu (Dose History & Settings), Mom/Dad detail sheets, and Add Medicine camera message all passed with 0 console errors and 0 failed requests. |
| Live Supabase Tables & RPCs (`MediTrack`) | Fail | **Root cause:** `public` schema has 0 tables, 0 functions, 0 migrations, and 0 RLS policies. `001_medman_init.sql` was never run on the live database, causing HTTP `404` on `/rest/v1/household_members` and `/rest/v1/rpc/create_household`. |
| Live Supabase Logs | Fail | Edge logs confirm repeated HTTP `404` errors on `POST /rest/v1/rpc/create_household` (5 calls, latest `2026-12-23T17:23:50Z`) and `GET /rest/v1/household_members`. |
| Supabase Security & Performance Advisors | Warning | Performance: 0 issues. Security: 1 warning (`auth_leaked_password_protection` disabled in Auth settings). Re-run advisors after creating tables. |

### 3. Changes Made
- `src/components/medman/FamilyCircleSection.tsx` — **Before:** `catch` blocks used `err instanceof Error`, which failed for Supabase `PostgrestError` plain objects and hid the real error behind `"Could not create family."` / `"Could not join family."` / `"Could not load family details."`. **After:** Added `formatSupabaseError()` to display `[CODE] message — hint` in the alert box with `break-words`.
- `PROGRESS.md` — Created this progress log at the project root.
- `supabase/migrations/001_medman_init.sql` — **Not edited** (left untouched per Lovable database rule in `AGENTS.md`).
- Live Supabase database (`MediTrack`) — **Not modified** (SQL snippet provided for manual run or confirmation).

### 4. Commands & SQL Run
- `npm.cmd test`: 2 passed (23/23 tests).
- `npx.cmd tsc --noEmit`: exit 0.
- `npm.cmd run build`: exit 0 (minor warnings: `vite-tsconfig-paths` native option hint, `index-*.js` > 500 kB, Nitro `inlineDynamicImports` warning).
- `git status` & `git check-ignore -v` (run via GitHub Desktop's bundled `git.exe`, since `git` is not on default PowerShell `PATH`): confirmed `.env`, `.env.local`, `.env.production`, `supabase/functions/.env` are ignored. Modified/untracked app files are ready for commit when the team chooses.
- **SQL still to run manually in Supabase SQL Editor (`MediTrack`):**
  1. Paste and run the entire contents of `supabase/migrations/001_medman_init.sql` (creates all 5 tables with RLS enabled, helper/trigger functions, policies, and RPCs `create_household` & `join_household_by_code`).
  2. Immediately after, run the idempotent backfill & schema cache reload below (2 users already exist in `auth.users` before the trigger existed):
     ```sql
     insert into public.profiles (id, display_name)
     select
       u.id,
       nullif(trim(coalesce(u.raw_user_meta_data ->> 'display_name', '')), '')
     from auth.users as u
     on conflict (id) do nothing;

     notify pgrst, 'reload schema';
     ```

### 5. Still Open / Delegated to Team
- Run `supabase/migrations/001_medman_init.sql` + the backfill/`NOTIFY` snippet in Supabase SQL Editor (`MediTrack`), then re-test **Create Family** and **Join Family** while signed in (with two accounts if possible).
- After running the SQL, re-check Supabase **Security Advisor** and **Performance Advisor** to confirm all 5 tables have RLS enabled and no new errors appear.
- Turn on **Leaked Password Protection** in Supabase Dashboard -> Authentication -> Providers/Password settings (requires checking your plan/Auth settings).
- Add `git` to Windows `PATH` if teammates want to run `git` commands directly from PowerShell (currently using GitHub Desktop's bundled `git.exe`).
- Keep `medicines` and `dose_logs` on `localStorage` until **Create Family** and **Join Family** pass end-to-end on live Supabase.
- Manual UI/mobile checks by the team (Take/Skip/Undo, zero-stock lockout, decimal doses, duplicate batch merge, expiry badges, signed-in Family Circle copy-code button).
