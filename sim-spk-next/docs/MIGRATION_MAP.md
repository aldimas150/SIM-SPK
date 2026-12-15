# Audit and migration map

The original app remains in `../backend`, `../frontend`, and `../database`. All migration files are in `sim-spk-next`; no source project files or MySQL rows were deleted. The source audit covered the React entry point and page builders, CSS/JS assets, Express API dispatcher, DB pool, Excel parser/import transaction, summary calculations, CSV export, admin setup, schema, and local active-period aggregates.

## Page and frontend file map

| Existing source | Existing responsibility | Next.js destination |
|---|---|---|
| `frontend/src/main.jsx` | React mount, legacy page selection, session/CSRF API client, form delegation, loading overlay, guards, Summary detail selection and chart synchronization | `src/components/layout/LegacyClient.jsx`; page routing/guards in `src/app/**/page.jsx`; request logic remains within the client shell and delegates to Route Handlers |
| `frontend/src/nativeViews.js` `login(ctx)` | Login view markup and page styling | `src/components/ui/login-template.js` |
| `frontend/src/nativeViews.js` `upload(ctx)` | Excel upload, validation messages, history, sample downloads | `src/components/imports/upload-template.js` |
| `frontend/src/nativeViews.js` `section_admins(ctx)` | PIC table, create/edit/delete forms and filters | `src/components/pics/section-admins-template.js` |
| `frontend/src/nativeViews.js` `summary(ctx)` | KPI cards, Monitoring matrix, open/empty details, charts, tooltips, filter controls | `src/components/summary/summary-template.js` |
| Summary template parts and client interactions | Existing head, controls, matrix, details, charts; PIC/date selection and empty-workflow chart refresh | `src/components/summary/summary-template-{model,head,controls,matrix,details,charts}.js`, `src/hooks/useSummarySelection.js`, `src/components/charts/sync-empty-workflow-chart.js` |
| `frontend/src/nativeViews.js` shared HTML helpers | HTML escaping, Indonesian number/date formatting, safe JSON, logout markup | `src/lib/utils/legacy-view-helpers.js` |
| `frontend/src/LoadingContext.jsx`, `GlobalLoading.jsx`, `global-loading.css` | Shared loading state and animation | `src/components/layout/LoadingContext.jsx`, `GlobalLoading.jsx`; CSS in `src/styles/global-loading.css` |
| `frontend/src/lucideIconSystem.jsx`, `lucide-icons.css`, `button-system.css` | Existing Lucide icon hydration and button styles | `src/components/ui/lucideIconSystem.jsx`; `src/styles/lucide-icons.css`, `button-system.css` |
| `frontend/src/smooth.js`, `smooth.css` | Summary motion and table enhancements | `src/components/summary/smooth.js`; `src/styles/smooth.css` |
| `frontend/public/**` | Logo, styles, icons, scripts and sample Excel workbooks | `public/**`, paths preserved |
| Inline Summary style blocks in `frontend/src/nativeViews.js` | Existing Summary styles, without selector or value changes | Split into `public/assets/css/summary-inline-01.css` through `summary-inline-12.css` and linked in their original order |
| `frontend/public/assets/js/close-month-nav.js` | Close chart month navigation and summary refresh | `public/assets/js/close-month-nav.js`, loaded by the existing Summary view |
| `frontend/public/assets/js/{app-shell,spk-detail-modal}.js` | Existing menu/tooltips and detail modal interactions | `public/assets/js/`, loaded by the view template |

There was no distinct Portal view in the source; the public Summary is the existing landing page. `/portal` therefore routes to `/summary`. Legacy `/?page=summary|login|import|section_admins|detail` URLs map to `/summary`, `/login`, `/import`, `/section-admins`, and `/summary#openSpkDetail`.

## API and backend map

The original `backend/server.js` uses one `GET/POST /api?page=...` dispatcher. The migration keeps that contract in `src/app/api/route.js` and also exposes explicit App Router endpoints:

| Legacy API | Existing behavior/response | Next endpoint and implementation |
|---|---|---|
| `GET /api?page=session` | Creates/returns CSRF token and current user | `GET /api/session`; `src/lib/server/auth/session.js` |
| `POST /api?page=login` | Admin email/password verification, bcrypt compatibility, optional 30-day remember, session regeneration | `POST /api/login`; `services/auth.js`, `auth/session.js` |
| `POST /api?page=logout` | CSRF validation and session regeneration | `POST /api/logout`; `auth/session.js` |
| `GET /api?page=summary` | Summary DTO, optional `import_id` or report year/month | `GET /api/summary`; `services/summary.js` |
| `GET /api?page=detail` | Same Summary DTO for detail consumers | `GET /api/detail`; `services/summary.js` |
| `GET /api?page=import&p=N` | 10-row import history page `{pg,per,total,imports}` | `GET /api/imports`; `services/imports.js` |
| `POST /api?page=import` | Multipart Header/Analisa files and transactional Excel import | `POST /api/imports`; `services/imports.js`, `services/excel.js` |
| `POST /api?page=delete_import` | Deletes an import; foreign keys cascade its rows | `DELETE /api/imports/[id]`; `services/imports.js` |
| `GET /api?page=section_admins` | Active PICs and distinct sections | `GET /api/section-admins`; `services/pics.js` |
| `POST /api?page=section_admins` | Create, edit, soft-delete, aliases and `created_by` rewrites in a transaction | `POST /api/section-admins`; `services/pics.js` |
| `GET /api?page=export&import_id=...` | CSV, Indonesian percent formatting, BOM, formula escaping and period filename | `GET /api/export`; `services/csv.js` |

Every mutation checks the existing administrator role and session CSRF token on the server. Import/PIC pages also check the session in their Server Components. Public Summary, detail and export remain controlled by `PUBLIC_SUMMARY` as before. The MySQL `sessions` table is reused; no session/database schema change is introduced. The new session module reads and writes the same `connect.sid` signed-cookie and MySQL-store format to keep compatible sessions when the same `SESSION_SECRET` is configured.

## Data and calculation map

| Existing source | Behavior kept | Next location |
|---|---|---|
| `backend/db.js` `options`, `db`, `q`, `tx` | mysql2/promise pool, parameterized queries, transaction commit/rollback, `dateStrings:true` | `src/lib/server/db.js`; SQL is isolated in `src/lib/server/repositories/*` |
| `backend/metrics.js` `serial`, `date`, `metrics`, `value` | Excel date conversion, existing workflow stage maxima and <=2, 3 through 7 days, >7 close categories | `src/lib/calculations/spk-metrics.js`
| `backend/excel.js` `read`, `ingest` | XLS/XLSX first sheet; Header 20 MB, Analisa 50 MB; latest valid Analysis `tgl.spk` period; Header lookup/alias handling; transactional upserts; rollback on unmatched SPK | Business logic in `src/lib/server/services/excel.js`; statements in `src/lib/server/repositories/imports.js` |
| `backend/summary.js` `summary`, `findImportForPeriod` | Import selection, all KPI/daily/PIC/chart/detail calculations, Lead Time and workflow status rules | Calculations in `src/lib/server/services/summary.js`; queries in `src/lib/server/repositories/summary.js` |
| `backend/csv.js` `createCsv`, `exportFilename` | Sort order, day columns, Indonesian percent, formula injection escaping and BOM | `src/lib/server/services/csv.js` |
| `backend/admin.js` | Interactive administrator upsert using bcrypt cost 12 | `scripts/create-admin.js`, `npm run admin`; lookup SQL in `src/lib/server/repositories/users.js` |
| `database/monitoring_spk.sql` | Existing tables, keys, indexes and foreign keys | `database/monitoring_spk.sql`, copied unchanged |
| `backend/{metrics,summary,csv}.test.js` | Existing unit coverage for duration, period selection and CSV | `tests/metrics.test.js`, `summary.test.js`, `csv.test.js` |

Lead Time is preserved exactly from the existing `summary.js`: Open SPK date age uses an Asia/Jakarta current-date string, and the average includes valid Open dates from the selected active import. Close SPK workflow duration continues to use `metrics.js` and its existing stage formula. No summary formula was redefined.

## Source API and page behaviors audited

- `login`: bcrypt admin lookup, legacy `$2y$` hash normalization, session regeneration, `remember` cookie and CSRF.
- `summary` / `detail`: selected import, period, KPIs, matrix, empty records, charts and detail data.
- `import`: file upload, validation, transaction, import history and delete.
- `section_admins`: active list, sections, transaction, section normalization, code alias and `created_by` updates.
- `export`: CSV download and error mapping.
- UI: existing CSS/markup, responsive matrix, 11 visible Admin/PIC rows, 31 dates, sticky total, sorting/filter/search, click-to-detail, chart navigation, charts, modal/tooltips and sample workbooks.

## Baseline before migration

- Backend tests: 9 passed, 0 failed.
- Frontend tests: 13 passed, 1 failed. The existing failure expects `external:showChartTooltip('open')` in the Summary chart script; it was already present before migration.
- Vite production build: passed (Vite 6.4.6).
- Read-only MySQL baseline, active import ID 3 / `2026-12`: 2,376 Total, 1,452 Open, 924 Close, 61.1111% Open, 7.3932506887 days Lead Time, 21 PIC rows and 1,452 open details.
- No DB write or DDL was performed during audit.

## After migration

- Next.js production build: passed on Next 16.5.1; App Router includes all pages and compatibility/explicit API routes.
- Next.js tests: 15 passed, 0 failed.
- Read-only Summary parity: old and migrated services returned deeply equal DTOs for active import ID 3 / `2026-12`; aggregate values match.
- HTTP smoke: legacy and explicit Summary APIs, page routing, public/admin guards, invalid login response, and logout passed.
- Isolated local MySQL integration: admin login/logout, PIC create/rename/delete, sample Header/Analisa import, history, Summary/export, import deletion, and unmatched-SPK rollback passed. The test creates and drops a temporary local schema; existing `monitoring_spk` data is untouched.
- Browser screenshot/DevTools verification could not run because the local Computer Use pipe failed during initialization and recovery. HTTP/runtime checks and source-template tests were used instead.
## Runtime and local database

The selected Next.js release is 16.5.1 (Node 20.9+); the existing Node is 26.13.1. Copy `.env.example` to `.env.local`, fill Laragon MySQL credentials, and use the same `SESSION_SECRET` as the Express installation when keeping current login cookies. See `README.md`. Do not copy the old `.env` into source control.
