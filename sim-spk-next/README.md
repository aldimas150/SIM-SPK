# SIM-SPK Next.js

The app uses PostgreSQL 18 and Node.js 20.9 or newer.

## Local setup

1. Run `npm ci`. Start PostgreSQL. For a new installation create an empty database named `monitoring_spk`.
2. For an empty installation run `database/postgresql.sql` in a transaction as the database owner with permission to install citext. Skip this step if the tables already exist.
3. Copy `.env.example` to `.env.local`. Set a fresh SESSION_SECRET and the credentials of a dedicated login role with CONNECT on the database, USAGE on public and the app sequences, and SELECT, INSERT, UPDATE, DELETE on the seven app tables. The local deployment uses sim_spk_app and Asia/Bangkok time.
4. On a new installation run `npm run admin` to create the administrator. Migrated users retain their password hashes. Sessions start empty.
5. Run `npm run dev` and open http://localhost:3000/summary. For production use `npm run build` then `npm start`. Set SESSION_COOKIE_SECURE=true behind HTTPS.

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

Run `npm run test:http` with the server running on port 3000 and an imported report. Set TEST_BASE_URL for another port. Run `npm run test:import` to check login, PIC changes, imports, exports and rollback in a disposable local PostgreSQL database. For this isolated test, provide PGHOST, PGPORT, PGDATABASE, PGUSER and PGPASSWORD in .env.migration.local for a local PostgreSQL role with CREATEDB. Keep the application role separate.
