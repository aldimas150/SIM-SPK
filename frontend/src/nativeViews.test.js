import test from 'node:test'; import assert from 'node:assert/strict'; import * as views from './nativeViews.js';
const item = { id: 1, report_year: 2026, report_month: 11, created_at: '2026-11-01', header_filename: 'h', analisa_filename: 'a', header_count: 1, analisa_count: 1, status: 'processed' };
const row = { created_by: 'X', nama: 'X', bagian: 'A', open: 1, total: 1, daily: { 1: 1 }, daily_open_age: { 1: { under_3_days: 1, three_to_seven_days: 0, over_7_days: 0 } } };
const data = { imports: [item], total: 1, per: 10, pg: 1, pics: [{ created_by: 'X', display_name: 'X', section: 'A' }], sections: ['A'], rows: [row], totals: { daily: { 1: 1 } }, monthDays: 1, calendarDays: { 1: { date: '2026-11-01', weekday: 7, is_weekend: true } }, detailRows: [{ spk_no: 'X', tgl_spk: '2026-11-01', created_by: 'X', duration: 1 }], currentImport: item, importId: 1, chartOpen: { labels: ['X'], values: [1] }, chartClasses: { labels: ['X'] }, chartEmpty: { labels: [], values: [] } };
const getLogoutButton = html => {
  const start = html.indexOf('<button class="app-action primary" type="submit" aria-label="Keluar" title="Keluar">');
  assert.notEqual(start, -1, 'admin page should render the logout button');
  const end = html.indexOf('</button>', start) + '</button>'.length;
  return html.slice(start, end);
};
for (const [name, render] of Object.entries(views)) test(name, () => { for (const user of [null, { role: 'admin' }]) { const html = render({ data, user, edit: 'X' }); assert.match(html, /<body/); assert.doesNotMatch(html, /<\?php|index\.php/); } });
test('summary keeps the selected import period', () => {
  const html = views.summary({ data, user: { role: 'admin' } });
  assert.match(html, /window\.__spkCurrentImport=1/);
});
test('summary uses the Door Perspective logout icon and keeps dynamic matrix count controls', () => {
  const html = views.summary({ data, user: { role: 'admin' } });
  assert.match(html, /<svg class="auth-door-icon"[^>]*width="24" height="24" viewBox="0 0 24 24"/);
  assert.match(html, /M15\.5 12H22m0 0-3-3m3 3-3 3/);
  assert.doesNotMatch(html, /logout-door-icon|LogOut/);
  assert.match(html, /<div class="matrix-filter-group">[\s\S]*<span class="matrix-count" id="matrixCount"/);
  assert.match(html, /countLabel\.textContent=`\$\{visible\.length\} dari \$\{allRows\.length\} petugas`/);
  assert.ok(html.includes('action="/?page=logout"'));
});
test('public summary login action uses the inward Door Perspective icon', () => {
  const html = views.summary({ data, user: null });
  assert.match(html, /<svg class="auth-door-icon"[^>]*width="24" height="24" viewBox="0 0 24 24"/);
  assert.match(html, /M22 12h-6\.5m0 0 3-3m-3 3 3 3/);
  assert.doesNotMatch(html, /<svg[^>]*>[^<]*LogIn/);
});
test('Summary, Upload, and PIC pages share identical logout button markup', () => {
  const pages = [views.summary, views.upload, views.section_admins];
  const buttons = pages.map(render => getLogoutButton(render({ data, user: { role: 'admin' } })));
  assert.equal(buttons[0], buttons[1]);
  assert.equal(buttons[1], buttons[2]);
});
