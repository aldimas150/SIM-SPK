# SIM-SPK Next.js

Next.js App Router migration for the existing SIM-SPK application. The original React/Vite + Express implementation stays alongside this folder for comparison and rollback. Existing page HTML, CSS classes, images, scripts and XLSX sample downloads are reused.

## Requirements

- Node.js 20.9 or newer
- npm
- Laragon MySQL with the existing `monitoring_spk` database

## Local setup with Laragon

1. Start MySQL from Laragon. Keep the existing database and tables; this project does not run schema changes automatically.
2. Copy `.env.example` to `.env.local`.
3. Fill `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, and `DB_NAME` for the existing Laragon database.
4. Set `SESSION_SECRET` to the same value as the current Express deployment if existing `connect.sid` sessions should remain valid. It must be at least 32 characters.
5. Run the app:

   ```powershell
   npm install
   npm run dev
   ```

6. Open `http://localhost:3000/summary`. The existing Summary can remain public when `PUBLIC_SUMMARY=true` (default); Import and PIC pages require an Administrator.

For a production build, run `npm run build` followed by `npm run start`. `npm run admin` runs the existing interactive administrator create/update flow using `.env.local`.

## Environment

`.env.local` is ignored by Git. `.env.example` contains safe local defaults and placeholders; never commit DB passwords or session secrets. `SESSION_COOKIE_SECURE` may be `true` behind HTTPS. Keep it `false` for Laragon over local HTTP.

## Routes

| Page | Purpose |
|---|---|
| `/portal` | Existing public landing route, redirects to Summary because the old source had no distinct Portal template |
| `/login` | Administrator login |
| `/summary` | Public or admin Summary, based on `PUBLIC_SUMMARY` |
| `/import` | Administrator Excel upload and import history |
| `/section-admins` | Administrator PIC per Bagian management |

Legacy links such as `/?page=summary`, `/?page=login`, `/?page=import`, `/?page=section_admins` and `/?page=detail` continue to map to the new page routes. The compatibility `/api?page=...` route remains for existing browser scripts while explicit Route Handlers are available under `/api/session`, `/api/login`, `/api/logout`, `/api/summary`, `/api/detail`, `/api/imports`, `/api/imports/[id]`, `/api/section-admins` and `/api/export`.

## Test and build

```powershell
npm test
npm run build
```

The unit suite covers workflow duration, import-period selection, CSV output, view templates, chart/detail selection and month navigation. Additional checks are available when the local Laragon MySQL and dev server are running:

```powershell
npm run dev
# In another terminal:
npm run test:http
npm run test:db-parity
npm run test:import
```

`test:db-parity` reads the existing database and compares the old/new Summary DTOs. `test:import` is restricted to a loopback MySQL host; it creates a unique temporary schema from the existing SQL, exercises login/PIC/import/export/rollback, and drops only that temporary schema afterward. The running app itself never creates or changes database tables. See `docs/BASELINE.md` for the recorded results and browser verification limitation.

## Migration details

See [`docs/MIGRATION_MAP.md`](docs/MIGRATION_MAP.md) for the audited source-to-target map, legacy API contracts, session compatibility and calculation findings. The source React/Vite and Express folders were retained; no migration step modifies the live MySQL data or schema.
