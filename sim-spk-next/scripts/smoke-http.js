import assert from 'node:assert/strict';
import { db, q } from '../src/lib/server/db.js';

const base = process.env.TEST_BASE_URL || 'http://127.0.0.1:3000';
const temporarySessionIds = new Set();
const cookiePair = (response) => {
  const value = response.headers.get('set-cookie')?.split(';', 1)[0];
  if (!value) return null;
  try {
    const signed = decodeURIComponent(value.slice(value.indexOf('=') + 1));
    const id = signed.startsWith('s:') ? signed.slice(2).split('.')[0] : null;
    if (id) temporarySessionIds.add(id);
  } catch { /* An unparseable cookie cannot be used for this check. */ }
  return value;
};

try {
  const summaryPage = await fetch(base + '/summary');
  assert.equal(summaryPage.status, 200);
  assert.match(await summaryPage.text(), /__next/);

  const importPage = await fetch(base + '/import', { redirect: 'manual' });
  assert.equal(importPage.status, 307);
  assert.equal(importPage.headers.get('location'), '/login');

  const sessionResponse = await fetch(base + '/api?page=session');
  assert.equal(sessionResponse.status, 200);
  assert.equal(sessionResponse.headers.get('cache-control'), 'no-store');
  let cookie = cookiePair(sessionResponse);
  const session = await sessionResponse.json();
  assert.equal(session.user, null);
  assert.ok(session.csrf);

  const headers = { cookie };
  const summaryResponse = await fetch(base + '/api?page=summary', { headers });
  assert.equal(summaryResponse.status, 200);
  const summary = await summaryResponse.json();
  const [expected] = await q(`
    WITH latest AS (
      SELECT id, make_date(report_year, report_month, 1) AS start_date
      FROM spk_imports ORDER BY report_year DESC, report_month DESC, id DESC LIMIT 1
    ), data AS (
      SELECT a.*, tgl_spk >= start_date AND tgl_spk < start_date + interval '1 month' AS in_period
      FROM latest JOIN spk_analyses a ON a.spk_import_id = latest.id
    ), dated AS (
      SELECT *, max(tgl_spk) FILTER (WHERE in_period) OVER () AS ref FROM data
    )
    SELECT spk_import_id, sum(spk_count) AS total,
      coalesce(sum(is_open) FILTER (WHERE in_period), 0) AS open,
      avg(greatest(0, ref - tgl_spk)) FILTER (
        WHERE is_open = 1 AND tgl_spk IS NOT NULL AND ref IS NOT NULL
      )::float8 AS lead
    FROM dated GROUP BY spk_import_id
  `);
  assert.ok(expected, 'HTTP smoke requires an imported report');
  assert.equal(summary.importId, expected.spk_import_id);
  assert.equal(summary.totals.total_spk, expected.total);
  assert.equal(summary.totals.open, expected.open);
  assert.equal(summary.totals.closed, expected.total - expected.open);
  assert.equal(summary.totals.lead_time_spk, expected.lead);

  const explicitApiResponse = await fetch(base + '/api/summary', { headers });
  assert.equal(explicitApiResponse.status, 200);
  const explicitApi = await explicitApiResponse.json();
  assert.equal(explicitApi.importId, summary.importId);
  assert.equal(explicitApi.totals.total_spk, summary.totals.total_spk);

  const importApi = await fetch(base + '/api?page=import', { headers });
  assert.equal(importApi.status, 401);
  const picsApi = await fetch(base + '/api?page=section_admins', { headers });
  assert.equal(picsApi.status, 401);

  const invalidLogin = new FormData();
  invalidLogin.set('_csrf', session.csrf);
  invalidLogin.set('email', 'migration-test-invalid@example.invalid');
  invalidLogin.set('password', 'not-a-real-password');
  const loginResponse = await fetch(base + '/api?page=login', { method: 'POST', headers, body: invalidLogin });
  assert.equal(loginResponse.status, 401);

  const logout = new FormData();
  logout.set('_csrf', session.csrf);
  const logoutResponse = await fetch(base + '/api?page=logout', { method: 'POST', headers, body: logout });
  assert.equal(logoutResponse.status, 200);
  cookie = cookiePair(logoutResponse);
  const loggedOut = await (await fetch(base + '/api?page=session', { headers: { cookie } })).json();
  assert.equal(loggedOut.user, null);

  console.log('HTTP smoke passed: page routing, legacy/explicit Summary APIs, totals, access guard, invalid-login response and logout.');
} finally {
  if (temporarySessionIds.size) {
    await q('DELETE FROM sessions WHERE session_id = ANY($1::text[])', [[...temporarySessionIds]]);
  }
  await db.end();
}
