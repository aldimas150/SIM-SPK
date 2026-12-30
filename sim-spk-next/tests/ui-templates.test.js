import assert from 'node:assert/strict';
import test from 'node:test';
import { login } from '../src/components/ui/login-template.js';
import { upload } from '../src/components/imports/upload-template.js';
import { section_admins } from '../src/components/pics/section-admins-template.js';
import { summary } from '../src/components/summary/summary-template.js';

const item = { id: 1, report_year: 2026, report_month: 11, created_at: '2026-11-01', header_filename: 'h', analisa_filename: 'a', header_count: 1, analisa_count: 1, status: 'processed' };
const row = { created_by: 'X', nama: 'X', bagian: 'A', open: 1, total: 1, daily: { 1: 1 }, daily_open_age: { 1: { under_3_days: 1, three_to_seven_days: 0, over_7_days: 0 } } };
const data = { imports: [item], total: 1, per: 10, pg: 1, pics: [{ created_by: 'X', display_name: 'X', section: 'A' }], sections: ['A'], rows: [row], totals: { daily: { 1: 1 } }, monthDays: 1, calendarDays: { 1: { date: '2026-11-01', weekday: 7, is_weekend: true } }, detailRows: [{ spk_no: 'X', tgl_spk: '2026-11-01', created_by: 'X', duration: 1 }], currentImport: item, importId: 1, chartOpen: { labels: ['X'], values: [1] }, chartClasses: { labels: ['X'] }, chartEmpty: { labels: [], values: [] } };

test('each migrated view retains its existing HTML document and form structure', () => {
  for (const [render, context] of [
    [login, { data, user: null }],
    [upload, { data, user: { role: 'admin' } }],
    [section_admins, { data, user: { role: 'admin' } }],
    [summary, { data, user: null }],
  ]) {
    const html = render(context);
    assert.match(html, /<html lang="id">/);
    assert.match(html, /<body/);
    assert.doesNotMatch(html, /<\?php|index\.php/);
  }
});

test('PIC editing keeps the table read-only and isolates the save form in a dialog', () => {
  const html = section_admins({ data, user: { role: 'admin' }, edit: 'X' });
  const table = html.match(/<tbody\b[^>]*>[\s\S]*?<\/tbody>/)?.[0];
  assert.match(table, />Edit</);
  assert.match(table, /aria-controls="picDeleteDialog"/);
  assert.doesNotMatch(table, /name="(?:new_code|section|name)"/);
  const dialog = html.match(/<dialog\b[^>]*>[\s\S]*?<\/dialog>/)?.[0];
  assert.match(dialog, /name="action" value="save"/);
  for (const field of ['code', 'new_code', 'section', 'name']) {
    assert.ok(dialog.includes(`name="${field}"`), field);
  }
  assert.match(dialog, />Batal</);
  assert.match(dialog, />Simpan</);
});

test('PIC deletion requires confirmation outside the table', () => {
  const html = section_admins({ data, user: { role: 'admin' } });
  assert.doesNotMatch(html, /confirm\s*\(/);
  const table = html.match(/<tbody\b[^>]*>[\s\S]*?<\/tbody>/)[0];
  assert.doesNotMatch(table, /type="submit"/);
  const dialog = html.match(/<dialog[^>]*id="picDeleteDialog"[\s\S]*?<\/dialog>/)[0];
  assert.match(dialog, /name="action" value="delete"/);
  assert.match(dialog, /type="button"[^>]*autofocus>Batal/);
  assert.match(dialog, /type="submit"[^>]*>Ya, Hapus/);
});

test('Summary template keeps its selected import and monitoring charts', () => {
  const html = summary({ data, user: null });
  assert.match(html, /window\.__spkCurrentImport=1/);
  assert.match(html, /<canvas id="openChart"/);
  assert.match(html, /<canvas id="classChart"/);
  assert.match(html, /id="activityMatrix"/);
  assert.match(html, /id="openSpkDetail"/);
  assert.match(html, /summary-inline-01\.css/);
});
