import test from 'node:test';
import assert from 'node:assert/strict';
import { createCsv, exportFilename } from '../src/lib/server/services/csv.js';

const data = {
  rows: [
    { nama: 'PIC B', bagian: 'Bagian B', open: 5, total: 8, daily: { 1: 3, 2: 2 } },
    { nama: 'PIC C', bagian: 'Bagian C', open: 7, total: 7, daily: { 1: 4, 2: 3 } },
    { nama: 'PIC A', bagian: 'Bagian A', open: 5, total: 7, daily: { 1: 2, 2: 3 } },
  ],
  totals: { total_spk: 22, open: 17, closed: 5, pct_open: 77.2727273 },
  monthDays: 28,
  monthLabel: 'Februari 2026',
  currentImport: { report_year: 2026, report_month: 2 },
};

const parseLine = line => {
  const values = [];
  let value = '', quoted = false;
  for (let index = 0; index < line.length; index++) {
    const char = line[index];
    if (char === '"' && quoted && line[index + 1] === '"') { value += '"'; index++; }
    else if (char === '"') quoted = !quoted;
    else if (char === ',' && !quoted) { values.push(value); value = ''; }
    else value += char;
  }
  values.push(value);
  return values;
};

test('Summary CSV uses dynamic day columns, dashboard sort, and footer totals', () => {
  const csv = createCsv(data);
  assert.ok(csv.startsWith('\uFEFF'));
  const lines = csv.slice(1).split('\r\n');
  const header = parseLine(lines[7]);
  const expectedHeaders = ['Nama', 'Bagian', 'SPK Open', ...Array.from({ length: 28 }, (_, index) => String(index + 1)), 'Total SPK'];
  assert.deepEqual(header, expectedHeaders);
  assert.equal(header.length, 32);

  assert.deepEqual(parseLine(lines[8]).slice(0, 3), ['PIC C', 'Bagian C', '7']);
  assert.deepEqual(parseLine(lines[9]).slice(0, 3), ['PIC A', 'Bagian A', '5']);
  assert.deepEqual(parseLine(lines[10]).slice(0, 3), ['PIC B', 'Bagian B', '5']);

  const totalRow = parseLine(lines[11]);
  assert.equal(totalRow[0], 'Jumlah');
  assert.equal(totalRow[2], '17');
  assert.equal(totalRow[3], '9');
  assert.equal(totalRow[4], '8');
  assert.equal(totalRow.at(-1), '22');
});

test('Summary CSV includes dashboard KPI values and period label', () => {
  const lines = createCsv(data).slice(1).split('\r\n').map(parseLine);
  assert.deepEqual(lines[0], ['Summary Monitoring SPK', 'Februari 2026']);
  assert.deepEqual(lines[2], ['Total SPK', '22']);
  assert.deepEqual(lines[3], ['SPK Open', '17']);
  assert.deepEqual(lines[4], ['SPK Close', '5']);
  assert.deepEqual(lines[5], ['Persentase Open', '77,3%']);
});

test('Summary export does not emit detail SPK columns', () => {
  assert.doesNotMatch(createCsv(data), /No\.SPK|Status SPK|Created By/);
});

test('export filename uses Summary report format', () => {
  assert.equal(exportFilename(2026, 2), 'Summary-Monitoring-SPK-2026-02.csv');
});
