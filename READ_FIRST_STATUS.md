# ⚠️ READ FIRST — Honest Status of This Package

This package now contains **your complete original project** plus **the new files I wrote**. But you need to know precisely what is and isn't done, so you don't deploy something broken.

## What this package contains

**Your original, working code (unchanged):**
- `backend/app.py` (the real 106 KB Flask app, all 58 original endpoints)
- `backend/static/index.html` + `frontend/index.html` (the real web app)
- All 17 original mobile screens, `App.tsx`, stores, types
- Original `config.yaml`, `docker-compose.yml`, `start.sh`, PDFs

**New files I wrote (NOT yet wired into the app):**
- `backend/new_endpoints.py` — rent + tenant endpoints and the *replacement* versions of `initiate_payment`, `approve_visitor`, `reject_visitor`
- `backend/migrations.sql` — new tables/columns
- `backend/config_loader.py`, `backend/config_endpoints.py` — env-config system
- `config/dev.conf`, `config/prod.conf`
- `mobile/src/api/client-updated.ts`, `mobile/src/screens/owner/MyTenantsScreen.tsx`, `mobile/src/screens/tenant/RentPaymentScreen.tsx`, `mobile/app.config.js`
- `helm/`, `docker-compose.prod.yml`, `scripts/integrate.sh`, `docs/`

## What is NOT done (important)

I wrote these files but did **not** integrate, run, or test any of them. Specifically still open:

1. **`new_endpoints.py` is not merged into `app.py`.** It references helpers from your app (`qone`, `qrun`, `qall`, `r2d`, `r2l`, `ok`, `err`, `paginate`, `_get_user_flat`, `g`, `auth_required`, `admin_only`, `plan_required`, `_now`, decorators, `datetime`, `random`, `string`). It will only work once pasted into `app.py`'s namespace (or refactored into a Blueprint with proper imports). As-is, it will not run standalone.

2. **Duplicate-route risk.** `new_endpoints.py` redefines `initiate_payment`, `approve_visitor`, and `reject_visitor`. Your `app.py` already defines those. If you naively append the file, Flask will raise an "View function mapping is overwriting an existing endpoint function" error. You must **delete the old versions in `app.py` first**, then add the new ones.

3. **New tables aren't created by the app.** `migrations.sql` must be run against the DB manually, OR you fold those `CREATE TABLE` statements into `init_db()` in `app.py`. The app won't create them on its own yet.

4. **`config_loader.py` isn't used by `app.py`.** Your app currently reads `config.yaml` its own way. The new loader/`dev.conf`/`prod.conf` are not connected unless you change `app.py` to import and use them. The `${VAR}` substitution in `prod.conf` only works through that loader.

5. **`scripts/integrate.sh` does a blind `cat new_endpoints.py >> app.py`.** Given points 1–2, that script will currently produce a backend that fails to start. Don't run it as-is — follow the manual steps below instead.

6. **Mobile screens aren't registered.** `MyTenantsScreen` and `RentPaymentScreen` exist but aren't added to navigation in `App.tsx`, and `client-updated.ts` is a separate file from your existing `client.ts`.

7. **Nothing has been executed or tested** — not the migrations, not the endpoints, not the mobile build. Treat all of it as draft code to review.

## Suggested order to actually make it work

1. Back up your DB.
2. In `app.py`, **remove** the existing `initiate_payment`, `approve_visitor`, `reject_visitor` functions.
3. Paste the contents of `new_endpoints.py` into `app.py` (below the helpers it depends on), removing its `@app.route("/api/payments/initiate"...)` duplicates only if you kept yours — keep exactly one definition of each route.
4. Add the new `CREATE TABLE`/`ALTER TABLE` statements to `init_db()` (or run `migrations.sql` once against the DB). Note SQLite throws on `ALTER TABLE ADD COLUMN` if the column already exists — run those once, guarded.
5. Decide whether to adopt `config_loader.py`. If yes, change `app.py` to use it and move `config_endpoints.py` routes in too. If no, delete those three files to avoid confusion.
6. For mobile: reconcile `client-updated.ts` with `client.ts` (merge, don't keep both), then register the two new screens in `App.tsx` navigation.
7. Run locally, fix errors, then test the specific flows in `docs/INTEGRATION_CHECKLIST.md`.

## The owner/tenant analysis is still valid

The bugs described in `docs/OWNER_VS_TENANT_ANALYSIS.md` are real and worth fixing — that analysis came from reading your actual `app.py`. The fix code is a starting point, not a tested drop-in.

If you'd like, I can do the real integration: edit `app.py` directly so the routes are merged correctly (no duplicates), fold the schema into `init_db()`, and wire the config loader — then hand you a backend that at least starts cleanly. That's the honest next step.
