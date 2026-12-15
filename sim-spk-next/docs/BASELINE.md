# Migration verification

## Before migration

- Express backend tests: 9 passed.
- React/Vite tests: 13 passed and 1 failed before any migration work. The existing failing assertion expected the open-chart script to contain `external:showChartTooltip('open')`.
- Vite production build: passed.
- Read-only MySQL Summary for active import 3 (`2026-12`): 2,376 Total SPK; 1,452 Open; 924 Close; 61.1111% Open; 7.3932506887 day Lead Time; 21 PIC rows; 1,452 open-detail rows.
- The audit issued no DB writes or DDL.

## Migration checks

- Next.js 16.5.1 production build: passed.
- New-project unit tests: 15 passed, 0 failed.
- Read-only database parity: the migrated Summary DTO deeply matches the old service for import ID 3 (`2026-12`): 2,376 total; 1,452 Open; 924 Close; 61.1111% Open; 7.3932506887 days Lead Time; 21 PIC rows; 1,452 detail rows.
- HTTP smoke: page and legacy URL routing, old and explicit Summary APIs, public/admin access guards, invalid-login response, and logout passed.
- Isolated MySQL integration: Administrator login/logout, PIC create/rename/delete, sample Header/Analisa upload and import history, Summary/export, import deletion, and transaction rollback for an unmatched SPK passed. The test created and dropped a temporary local schema. The existing `monitoring_spk` schema and rows were not changed.
- Browser screenshot and DevTools verification could not run because the local Computer Use pipe was unavailable after initialization and recovery. Runtime API checks, rendered route responses, source-template tests, and chart/detail interaction tests were used instead.
