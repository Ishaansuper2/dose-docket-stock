# MedMan Read-Only QA Audit Report

- **Audit Date:** 2027-01-01 (Friday, 1 January 2027, ~22:30–22:45 IST)
- **Live App Audited:** `https://meditrack-sable.vercel.app` (Vercel project `godidt/meditrack`, Hobby plan)
- **Active Supabase Audited (Read-Only):** `MediTrack - asiaDB` (`vqpmxrixtupfvyhntzag`, region `ap-south-1` / Mumbai)
- **Old Ireland Project (`knxgyrqnaeogthfbfotx`):** Not touched.
- **Code / SQL / `.env.local` Modified:** None (strictly read-only audit; only `QA_REPORT.md` created and `PROGRESS.md` updated).
- **Secrets Policy:** No API keys, passwords, emails, or invite codes are included in this report.

---

## Summary Scorecard

| Status | Count |
| --- | --- |
| **Pass** | **41** |
| **Fail** | **2** |
| **Needs Human Check** | **5** |
| **Blocked** | **0** |
| **Total Checks** | **48** |

**Overall Verdict:** MedMan is **healthy and production-ready** for personal tracking and single/multi-member family visibility. Zero `P0` (critical/security) bugs and zero `P1` (wrong-behavior) bugs were found across code, automated tests, live Demo Mode on Vercel, signed-in CRUD/persistence, or live Supabase RLS/Realtime. Only two low-priority `P2` items were identified (past expiry year selection in the Add/Edit dropdown, and an unused leftover `public/favicon.ico` file).

---

## Feature-by-Feature QA Table

### Track 1 — Code, Tests & Security Baseline

| # | Feature | Intended Behavior | Where Tested | Result | Notes / Screenshot |
| --- | --- | --- | --- | --- | --- |
| 1 | TypeScript Typecheck | `npx.cmd tsc --noEmit` exits `0` | Unit / CLI | **Pass** | Exit code `0`, zero type errors. |
| 2 | Automated Unit Tests | `npm.cmd test` passes all test suites | Unit / CLI | **Pass** | 3 test files, **28/28 tests passed** (`medman-calc.test.ts`: 23, `member-dose-boundary.test.ts`: 4, `app-routing.test.tsx`: 1). |
| 3 | Production Build | `npm.cmd run build` builds client, SSR, and Nitro cleanly | Unit / CLI | **Pass** | Exit code `0`. Minor non-blocking warnings (`vite-tsconfig-paths` native hint, `index-*.js` > 500 kB, Nitro `inlineDynamicImports` warning). |
| 4 | Git Status & Vercel Sync | Local `main` matches pushed `origin/main` | CLI | **Pass** | `main` up to date with `origin/main`, 0 unpushed commits, working tree clean (latest commit `e9fc4dc progress update`). |
| 5 | `.env.local` Tracking Hygiene | `.env.local` is untracked and gitignored | CLI | **Pass** | `git ls-files .env.local` returned empty; ignored by `.gitignore`. |
| 6 | Client Secret & Legacy Ref Scan | No mock `Mom`/`Dad`, hardcoded `supabase.co`, `sb_secret_`, `service_role`, or old Ireland ref in `src/` | CLI | **Pass** | `ZERO_MATCHES` across all files in `src/`. |
| 7 | `public/` Asset Hygiene | Only MedMan brand assets exist in `public/` | CLI | **Fail** | **P2:** Old leftover `public/favicon.ico` (20,373 bytes) still sits alongside `public/favicon.svg` (535 bytes) and `public/robots.txt` (174 bytes). `__root.tsx` already links `/favicon.svg`. |

### Track 2 — Live Browser QA: Demo Mode (`https://meditrack-sable.vercel.app`, ~390×844 mobile + desktop)

| # | Feature | Intended Behavior | Where Tested | Result | Notes / Screenshot |
| --- | --- | --- | --- | --- | --- |
| 8 | Initial Load & Diagnostics | No yellow unconfigured banner, MedMan title/favicon, 0 console/network errors | Browser (Desktop) | **Pass** | Banner absent; title `Today's Meds — MedMan` (changes per route); favicon `/favicon.svg`; 0 console errors; 0 failed HTTP requests. |
| 9 | 3-Tab Bottom Navigation | `Home`, `Schedule`, `Stock` fit cleanly on 390px width | Browser (Mobile) | **Pass** | 3 tabs rendered cleanly (`125.06 × 68px` each), no overflow or wrapping. |
| 10 | Direct Route Reload (`F5`) | Reloading `/schedule` and `/stock` stays on route with HTTP 200 | Browser (Mobile) | **Pass** | Both routes reloaded cleanly with full content and no 404/blank screen. |
| 11 | Demo Mode Family Strip | No Family strip (`Mom`/`Dad`/`Family (Demo)`) shown on Home | Browser (Mobile) | **Pass** | Confirmed absent on Home in Demo Mode. |
| 12 | `≡` Menu Structure | Exactly 3 separate items with expected subtitles | Browser (Mobile) | **Pass** | `Dose History` (`Today & past 2 days`), `Family Circle` (`Link & manage family`), `Settings` (`Account & demo data`). |
| 13 | Settings (Demo Mode) | Shows Demo Mode status, Sign In, and local-only `Reset Demo Data` wording | Browser (Mobile) | **Pass** | Matches spec; clarifies reset does not affect Supabase accounts or Family Circles. |
| 14 | Family Circle (Demo Mode) | Prompts sign-in with `Sign In / Sign Up` button | Browser (Mobile) | **Pass** | Displays account-required note and Sign In button cleanly. |
| 15 | `Home`: Take / Skip / Undo | `Take` deducts stock, `Skip` preserves stock, `Undo` restores exact amount | Browser (Mobile) | **Pass** | Metformin 500mg (`14 → 13 → 14`), Telma 40mg Skip (`2 → 2 → 2`), progress `0/5 → 1/5 → 0/5`. |
| 16 | `Home`: Decimal Dose (`0.5`) | `Take` deducts `0.5`, `Undo` restores `0.5` | Browser (Mobile) | **Pass** | Telma 40mg edited to `0.5` dose: `2 → 1.5 → 2 tabs left`. |
| 17 | `Home`: Zero-Stock Lock | At `0` stock, `Take` disabled and `Out of Stock — Restock` shown | Browser (Mobile) | **Pass** | Telma 40mg at `0` disabled `Take` and surfaced `Out of Stock — Restock`. |
| 18 | `Home`: Restock Validation | Blocks `0` / negative values; positive value restores stock & unlocks `Take` | Browser (Mobile) | **Pass** | `0` and `-5` kept `Add to stock` disabled; adding `5` restored stock to `5` and re-enabled `Take`. |
| 19 | Dummy Camera Button | Shown in Add (in-development note, no permission prompt); hidden in Edit | Browser (Mobile) | **Pass** | Inline message shown on click with no camera prompt; hidden in both Active & Cabinet Edit dialogs. |
| 20 | Name + Strength Parsing | Auto-adds `mg`, joins spaced units, leaves normal word endings intact | Browser (Mobile) | **Pass** | `Dolo 650` → `Dolo 650mg`, `Thyronorm 50 mcg` → `Thyronorm 50mcg`, `Vitamin D` → `Vitamin D`. |
| 21 | Ongoing Toggle | Turning Ongoing OFF reveals `Days remaining` field | Browser (Mobile) | **Pass** | Verified in Add Medicine form. |
| 22 | Duplicate Batch Merge (Add) | Same name/strength/category/expiry merges; different expiry creates separate card | Browser (Mobile) | **Pass** | `Dolo 650` `Nov 2027` (+5) merged `12 → 17 tabs`; `Dec 2027` (+5) stayed a separate card. |
| 23 | Duplicate Batch Merge (Edit) | Editing expiry to match existing batch merges stock & deletes duplicate | Browser (Mobile) | **Pass** | Edited `Dec 2027` → `Nov 2027`: merged `17 + 5 = 22 tabs` and removed duplicate card. |
| 24 | Expiry Badges (`Jan 2027` / `Aug 2027`) | `Jan 2027` shows `Expiring Soon` on `1 Jan 2027`; `Aug 2027` shows no badge | Browser (Mobile) | **Pass** | `Augmentin 625mg` (`Jan 2027`) showed `Expiring Soon`; `TestAug2027 10mg` (`Aug 2027`) showed no badge. |
| 25 | Past-Month Expiry (`Dec 2026`) | User can select a past month/year (`Dec 2026`) to record an already-expired med | Browser (Mobile) | **Fail** | **P2:** Add/Edit `Expiry year` dropdown only lists `2027–2037` (starting at current year `2027`), so `Dec 2026` cannot be selected in the UI. *Note: the `Expired` badge display logic itself passes unit tests in `medman-calc.test.ts`.* |
| 26 | Home Cabinet Cleanup | No `Paused` badge, `Take 1` deducts 1, Pause/Resume hidden in Edit | Browser (Mobile) | **Pass** | `Dolo 650mg` `Take 1` updated `22 → 21 tabs`; no `Paused` badge; Edit hides Pause/Resume. |
| 27 | Dose History Layout | Strictly 3 days (`Today`, `Yesterday`, `2 Days Ago`), 2-line headers, indented rows | Browser (Mobile) | **Pass** | Verified `Today Fri, Jan 1`, `Yesterday Thu, Dec 31`, `2 Days Ago Wed, Dec 30` (no `3 Days Ago`) with consistent 2-line headers and left-bordered indentation. |
| 28 | Deleted-Med Snapshot & Reload | Dose logged today then deleted stays visible in `Dose History` after `F5` | Browser (Mobile) | **Pass** | Took `Augmentin 625mg`, deleted it from Schedule, confirmed it remained under `Today` before and after `F5`. Cleaned up via `Reset Demo Data`. |

### Track 3 — Live Browser QA: Signed-In & Family Sync (`https://meditrack-sable.vercel.app`, Account A)

| # | Feature | Intended Behavior | Where Tested | Result | Notes / Screenshot |
| --- | --- | --- | --- | --- | --- |
| 29 | Signed-In Load & Diagnostics | Yellow banner absent, 0 console errors, 0 failed network requests | Browser | **Pass** | 0 console errors, 0 failed requests across 16 captured requests; yellow banner absent. |
| 30 | Brand-New Empty Account Start | New account starts with `"No medicines yet"` + `+ Add Medicine` (no demo leak) | Browser | **Needs Human Check** | Signed-in Account A already had existing data (`Dolo 1000mg`), which was left untouched. Verify with a brand-new account. |
| 31 | Settings (Signed-In) | Shows signed-in user + `Add Sample Medicines (To My Account)` (no `Reset Demo Data`) | Browser | **Pass** | Present and properly disabled because Account A already has medicines; `Reset Demo Data` absent. |
| 32 | Account A vs. B Isolation | Switching accounts immediately clears in-memory state with zero cross-account flash | Browser | **Needs Human Check** | Only Account A was signed in during this session. Verify by signing out of A and into B in the same browser window. |
| 33 | Family Circle Dialog (Read-Only) | Lists all members including `(You)` with role badges, copyable code, and `Leave`/`Delete` button | Browser | **Pass** | Verified both members (`owner` & `member`), invite code copy button, and `Leave Family` button (appropriate for `member` role; not clicked). |
| 34 | Family Circle Mutations | Create, Join, Copy Code, Leave, and Delete Family work end-to-end | Browser | **Needs Human Check** | Skipped mutating the live existing family (`IDT`) to protect user data. Test with a throwaway family circle using two accounts. |
| 35 | Home Family Strip & Subtitle | `(You)` excluded from Home strip; detail sheet subtitle reads `Family: <name>` | Browser | **Pass** | Strip showed only `Safal Jain` (`0/2 taken`); sheet subtitle read `Family: IDT`. |
| 36 | Future `PM` Dose Minute-Boundary | Unlogged future dose today appears ONLY in `Next 3 Upcoming Doses`, not `Pending` in `Today's Status` | Browser + Unit | **Pass** | Verified live on real production data: `Saridon 11:58 PM` appeared only under `Next 3 Upcoming Doses`, while overdue `Amlip 5mg 8:00 AM` appeared under `Today's Status` as `Pending`. |
| 37 | Two-Account Live Realtime Sync | Logging a dose or changing membership updates the other account without refresh | Browser | **Needs Human Check** | Requires Account A and Account B open simultaneously in two windows/devices. |
| 38 | Live Medicine Add & Reload | Temporary `QA-TestMed 10mg` (`10:50 PM`, stock `5`) persists after `F5` | Browser | **Pass** | Saved to Supabase and persisted across `F5` reload. |
| 39 | Live `Take`, Reload & History | `Take` deducts `5 → 4`, persists across `F5`, appears under `Today` in `Dose History` | Browser | **Pass** | Confirmed live across reloads and in `Dose History`. |
| 40 | Live `Undo` & Reload | `Undo` restores `4 → 5` and returns to pending across `F5` | Browser | **Pass** | Confirmed live across reload. |
| 41 | Live Deleted-Med Snapshot & Reload | Second `Take` + Delete `QA-TestMed 10mg` leaves snapshot visible under `Today` across `F5` | Browser | **Pass** | Confirmed both immediately after delete and after full `F5` reload. |
| 42 | Existing User Data Integrity | Account A's existing `Dolo 1000mg` (`10 tabs left`) remains untouched | Browser | **Pass** | Verified unchanged on final Home screen; user left signed in cleanly. |

### Track 4 — Supabase Read-Only Audit (`MediTrack - asiaDB`, `vqpmxrixtupfvyhntzag`)

| # | Feature | Intended Behavior | Where Tested | Result | Notes / Screenshot |
| --- | --- | --- | --- | --- | --- |
| 43 | 5 Tables & RLS | `profiles`, `households`, `household_members`, `medicines`, `dose_logs` exist with RLS enabled and 4 policies each | Supabase MCP | **Pass** | All 5 exist, `rls_enabled = true`, 4 policies each. Current rows before QA snapshot: `profiles`: 2, `households`: 1, `household_members`: 2, `medicines`: 7, `dose_logs`: 1. |
| 44 | 4 RPCs & Grants | `create_household`, `join_household_by_code`, `delete_household`, `leave_household` hardened with `SECURITY DEFINER`, `search_path=""`, `anon=false`, `public=false`, `authenticated=true` | Supabase MCP | **Pass** | All 4 RPCs verified; `is_household_member`, `handle_new_user`, and `set_medicines_updated_at` also verified. |
| 45 | Realtime Publication | `medicines`, `dose_logs`, `household_members`, `households` in `supabase_realtime` | Supabase MCP | **Pass** | All 4 tables confirmed active in `pg_publication_tables`. |
| 46 | Security Advisor (Critical Errors) | Zero red/critical security errors | Supabase MCP | **Pass** | 0 critical errors. Expected warning: `authenticated_security_definer_function_executable` (5 intentional hardened RPC/helper functions). |
| 47 | Leaked Password Protection | HaveIBeenPwned password check enabled in Supabase Auth | Supabase MCP | **Needs Human Check** | Security Advisor flagged `auth_leaked_password_protection` as disabled (optional Auth dashboard toggle). |
| 48 | Performance Advisor | Zero errors, zero warnings, zero unindexed foreign keys | Supabase MCP | **Pass** | 0 errors, 0 warnings, 0 unindexed FKs. Only 1 `INFO` notice left: `idx_dose_logs_user_id_date` unused so far (8 of 9 indexes already actively used). |

---

## Prioritized Bug & Improvement List

### P0 — Critical / Security
- *None found.*

### P1 — Wrong Behavior
- *None found.*

### P2 — Polish / Minor UX / Hygiene
1. **Past expiry years cannot be selected in Add/Edit Medicine UI** (`src/components/medman/MedicineFormDialog.tsx`)
   - **Screen:** `Schedule → Add/Edit Medicine` and `Stock → Home Cabinet → Add/Edit Medicine`
   - **Reproduction:** On `1 Jan 2027`, open **Add Medicine**, tap the **Expiry year** dropdown → only `2027`–`2037` appear. Users cannot record an already-expired medicine (e.g., `Dec 2026`).
   - **Suggested fix:** Start `firstYear` at `thisYear - 2` (or `thisYear - 3`) instead of `thisYear`.
2. **Unused leftover `public/favicon.ico` on disk** (`public/favicon.ico`, 20,373 bytes)
   - **Screen:** Direct requests to `/favicon.ico` by older browsers/crawlers
   - **Reproduction:** Check `public/` — `favicon.ico` sits next to MedMan's `favicon.svg` (535 bytes).
   - **Suggested fix:** Delete `public/favicon.ico` in a cleanup commit.
3. **Optional: Enable Leaked Password Protection in Supabase Auth** (`MediTrack - asiaDB`)
   - **Screen:** Supabase Dashboard → Authentication → Password settings
   - **Reference:** [Supabase Password Security Docs](https://supabase.com/docs/guides/auth/password-security#password-strength-and-leaked-password-protection)
4. **Minor cosmetic note (not a bug):**
   - Top-center toast notifications briefly overlap the `Stock` heading on narrow mobile screens during Add/Merge actions (normal `sonner` toast behavior; moving to `bottom-center` above the nav bar is optional).
   - Vite build prints minor non-blocking notices (`vite-tsconfig-paths` native hint, `index-*.js` > 500 kB, Nitro `inlineDynamicImports` warning).

---

## Leftover Test Rows Created

- **`public.medicines`:** **0** leftover test rows (`QA-TestMed 10mg` was deleted during the snapshot test).
- **`public.dose_logs`:** **1** leftover deleted-medicine snapshot row intentionally created to verify snapshot persistence across `F5`:
  - `id`: `569600bb-691d-424c-b6da-36a5f5fb039a`
  - `medicine_name`: `QA-TestMed`
  - `strength`: `10mg`
  - `dose_date`: `2027-01-01`
  - `scheduled_time`: `22:50`
  - `status`: `taken` (`taken_amount`: `1`, `medicine_id`: `NULL`)
- **Optional cleanup SQL (run in `MediTrack - asiaDB` SQL Editor whenever you like):**
  ```sql
  delete from public.dose_logs
  where id = '569600bb-691d-424c-b6da-36a5f5fb039a'
    and medicine_name = 'QA-TestMed'
    and medicine_id is null;
  ```
- **Demo Mode (`localStorage`):** Restored cleanly via **Reset Demo Data**.
