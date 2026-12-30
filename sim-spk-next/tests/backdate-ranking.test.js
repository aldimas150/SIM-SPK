import test from 'node:test';
import assert from 'node:assert/strict';
import { filterBackdateDetails, rankBackdateTables } from '../src/lib/calculations/backdate-ranking.js';

test('recaps sort counts descending with zero counts last', () => {
  const groups = [0, 8, 5, 10, 8].map((count, i) => ({
    labels: [String(i)], values: [10, 0, 0, 0, count],
  }));
  const report = rankBackdateTables({ sections: groups, admin: groups, details: [] });
  for (const rows of [report.sections, report.admin]) {
    assert.deepEqual(rows.map(row => row.values[4]), [10, 8, 8, 5, 0]);
  }
});

test('Backdate selection matches exact user or section and keeps search scoped', () => {
  const rows = [
    { user: 'A1', section: 'PG 1', code: 'SPK10' },
    { user: 'A10', section: 'PG 10', code: 'SPK11' },
    { user: 'A1', section: 'PG 2', code: 'SPK12' },
  ];
  const admin = { field: 'user', value: 'A1' };
  assert.deepEqual(filterBackdateDetails(rows, admin), [rows[0], rows[2]]);
  assert.deepEqual(filterBackdateDetails(rows, admin, 'spk11'), []);
  assert.deepEqual(filterBackdateDetails(rows, { field: 'section', value: 'pg 1' }), [rows[0]]);
  assert.deepEqual(filterBackdateDetails(rows, null), rows);
});
import { calculateBackdateFromRecords } from '../src/lib/calculations/spk-backdate.js';
import { buildBackdateChartData } from '../src/lib/calculations/backdate-chart-data.js';

test('unregistered codes count toward Backdate totals without adding admins', () => {
  const headers = [{ spk_code: '100', created_by: 'NEW', raw_data: { bagian: 'A' } }];
  const report = calculateBackdateFromRecords(headers, [{ created_by: 'PIC', display_name: 'Ana', section_name: 'A' }]);
  assert.deepEqual(report.admin.map(row => row.labels[1]), ['PIC']);
  assert.equal(report.total, 1);
  assert.equal(report.sections[0].values[0], 1);
});

test('Backdate ranks recaps by count, details by days and section bars by percentage', () => {
  const headers = [1, 0, 9, 8].map((days, i) => ({
    spk_code: String(i + 1),
    created_by: i === 2 ? 'A' : 'B',
    raw_data: JSON.stringify({ bagian: i === 2 ? 'X' : 'Y', 'tanggal spk': 46000, 'created on': 46000 + days }),
  }));
  const report = calculateBackdateFromRecords(headers.reverse());
  const charts = buildBackdateChartData(report);
  for (const rows of [report.admin, report.sections]) {
    assert.deepEqual(rows.map(row => row.values[4]), [2, 1]);
  }
  assert.deepEqual(report.details.map(row => row.days), [9, 8, 1]);
  assert.deepEqual(charts.admins.map(row => row.backdate), [2, 1]);
  assert.deepEqual(charts.sections.map(row => row.name), ['X', 'Y']);
  assert.deepEqual(charts.categories[0], { index: 2, count: 2 });
});
