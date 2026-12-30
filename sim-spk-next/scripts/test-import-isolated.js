import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import mysql from 'mysql2/promise';
import bcrypt from 'bcryptjs';
import XLSX from 'xlsx';

const projectRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const testDatabase = 'sim_spk_migration_test_' + Date.now();
const dbHost = process.env.DB_HOST || '127.0.0.1';
if (!['127.0.0.1', 'localhost', '::1'].includes(dbHost.toLowerCase())) {
  throw new Error('Isolated import tests are restricted to a local Laragon MySQL host.');
}
const rootConnection = await mysql.createConnection({
  host: dbHost,
  port: Number(process.env.DB_PORT || 3306),
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '',
  multipleStatements: true,
});
let created = false;
let testPool;

try {
  const [found] = await rootConnection.query('SELECT SCHEMA_NAME FROM INFORMATION_SCHEMA.SCHEMATA WHERE SCHEMA_NAME=?', [testDatabase]);
  assert.equal(found.length, 0, 'The isolated test database name must be unused');
  await rootConnection.query('CREATE DATABASE `' + testDatabase + '` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci');
  created = true;

  const schemaPath = path.join(projectRoot, 'database', 'monitoring_spk.sql');
  const schema = (await readFile(schemaPath, 'utf8'))
    .replaceAll('CREATE DATABASE IF NOT EXISTS monitoring_spk', 'CREATE DATABASE IF NOT EXISTS ' + testDatabase)
    .replaceAll('USE monitoring_spk;', 'USE ' + testDatabase + ';');
  await rootConnection.query(schema);
  await rootConnection.query('CREATE TABLE sessions(session_id VARCHAR(128) NOT NULL PRIMARY KEY, expires INT UNSIGNED NOT NULL, data MEDIUMTEXT) ENGINE=InnoDB');
  const hashedPassword = await bcrypt.hash('migration-test-password', 4);
  await rootConnection.query(
    'INSERT INTO users(name,email,password,role) VALUES(?,?,?,\'admin\')',
    ['Migration Test', 'migration-test@example.invalid', hashedPassword],
  );

  process.env.DB_NAME = testDatabase;
  const [{ db, q }, { ingest }, { summary }, { handleApi }] = await Promise.all([
    import('../src/lib/server/db.js'),
    import('../src/lib/server/services/excel.js'),
    import('../src/lib/server/services/summary.js'),
    import('../src/lib/server/api-handler.js'),
  ]);
  testPool = db;

  const callApi = (page, { cookie, method = 'GET', fields } = {}) => {
    const headers = cookie ? { cookie } : {};
    const [pageName, queryString = ''] = page.split('?');
    const url = 'http://localhost/api?page=' + pageName + (queryString ? '&' + queryString : '');
    return handleApi(new Request(url, {
      method,
      headers,
      ...(fields ? { body: fields } : {}),
    }), pageName);
  };
  const cookieFrom = (response) => response.headers.get('set-cookie')?.split(';', 1)[0] || '';

  const initialSession = await callApi('session');
  assert.equal(initialSession.status, 200);
  const initialSessionData = await initialSession.json();
  const initialCookie = cookieFrom(initialSession);
  assert.ok(initialCookie);

  const loginForm = new FormData();
  loginForm.set('_csrf', initialSessionData.csrf);
  loginForm.set('email', 'migration-test@example.invalid');
  loginForm.set('password', 'migration-test-password');
  loginForm.set('remember', '1');
  const loginResponse = await callApi('login', { cookie: initialCookie, method: 'POST', fields: loginForm });
  assert.equal(loginResponse.status, 200);
  const loggedIn = await loginResponse.json();
  const adminCookie = cookieFrom(loginResponse);
  assert.equal(loggedIn.user.role, 'admin');
  assert.match(loginResponse.headers.get('set-cookie'), /Max-Age=25919\d{2}/);
  assert.notEqual(adminCookie, initialCookie, 'Login must rotate the session ID');

  const createPic = new FormData();
  createPic.set('_csrf', loggedIn.csrf);
  createPic.set('action', 'create');
  createPic.set('new_code', 'MIGRATION-TEST-PIC');
  createPic.set('name', 'Migration Test PIC');
  createPic.set('section', 'Migration Test Section');
  const createdPicResponse = await callApi('section_admins', { cookie: adminCookie, method: 'POST', fields: createPic });
  assert.equal(createdPicResponse.status, 200);
  assert.equal((await createdPicResponse.json()).message, 'Data PIC berhasil disimpan');

  const savePic = new FormData();
  savePic.set('_csrf', loggedIn.csrf);
  savePic.set('action', 'save');
  savePic.set('code', 'MIGRATION-TEST-PIC');
  savePic.set('new_code', 'MIGRATION-TEST-RENAMED');
  savePic.set('name', 'Migration Test PIC');
  savePic.set('section', 'Migration Test Section');
  const savedPicResponse = await callApi('section_admins', { cookie: adminCookie, method: 'POST', fields: savePic });
  assert.equal(savedPicResponse.status, 200);
  const picListResponse = await callApi('section_admins', { cookie: adminCookie });
  assert.ok((await picListResponse.json()).pics.some((pic) => pic.created_by === 'MIGRATION-TEST-RENAMED'));

  const headerBuffer = await readFile(path.join(projectRoot, 'public', 'data-contoh', 'Header.xlsx'));
  const analysisBuffer = await readFile(path.join(projectRoot, 'public', 'data-contoh', 'Analisa.xlsx'));
  const importForm = new FormData();
  importForm.set('_csrf', loggedIn.csrf);
  importForm.set('header_file', new File([headerBuffer], 'Header Pine.XLSX'));
  importForm.set('analisa_file', new File([analysisBuffer], 'Analisa pine.XLSX'));
  const importResponse = await callApi('import', { cookie: adminCookie, method: 'POST', fields: importForm });
  assert.equal(importResponse.status, 200);
  assert.match((await importResponse.json()).message, /Import berhasil/);
  const imported = await summary();
  assert.ok(imported.currentImport);
  assert.equal(imported.totals.total_spk, 5);
  const [categories] = await db.query(
    'SELECT tepat_waktu, tiga_tujuh_hari, lebih_tujuh_hari FROM spk_analyses ORDER BY spk_no',
  );
  assert.deepEqual(categories.map(row => Object.values(row).map(Number)), [
    [1, 0, 0], [0, 1, 0], [0, 0, 1], [0, 0, 0], [0, 0, 0],
  ]);
  const [[firstHeader]] = await db.query('SELECT raw_data FROM spk_headers ORDER BY spk_code LIMIT 1');
  const raw = JSON.parse(firstHeader.raw_data);
  assert.deepEqual([raw['kode bagian 1'], raw['kode bagian 2'], raw['kode bagian']], ['PL1', '', 'BB11']);
  assert.ok(imported.totals.open + imported.totals.closed === imported.totals.total_spk);
  const historyResponse = await callApi('import', { cookie: adminCookie });
  assert.equal((await historyResponse.json()).total, 1);
  const exportResponse = await callApi('export?import_id=' + imported.importId, { cookie: adminCookie });
  assert.equal(exportResponse.status, 200);
  assert.match(exportResponse.headers.get('content-type'), /text\/csv/);

  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, XLSX.utils.aoa_to_sheet([['No.SPK', 'Tgl.SPK'], ['MISSING-IMPORT-TEST', '2099-01-01']]), 'Analisa');
  const invalidAnalysis = XLSX.write(workbook, { type: 'buffer', bookType: 'xlsx' });
  await assert.rejects(
    () => ingest(
      { originalname: 'Header.xlsx', size: headerBuffer.length, buffer: headerBuffer },
      { originalname: 'Analisa.xlsx', size: invalidAnalysis.length, buffer: invalidAnalysis },
      1,
    ),
    /SPK tidak ditemukan pada Header/,
  );
  const [[partial]] = await db.query('SELECT COUNT(*) AS count FROM spk_imports WHERE report_year=2099 AND report_month=1');
  assert.equal(Number(partial.count), 0, 'Failed import must roll back its import row');

  const excelFile = (name, rows) => {
    const book = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(book, XLSX.utils.aoa_to_sheet(rows), name);
    const buffer = XLSX.write(book, { type: 'buffer', bookType: 'xlsx' });
    return { originalname: name + '.xlsx', size: buffer.length, buffer };
  };
  const replace = (numbers, status, extra = []) => ingest(
    excelFile('Header', [['Kode SPK', 'SPK Status', 'Created By'], ...numbers.map(n =>
      [n, status, n === 'A' ? 'MIGRATION-TEST-RENAMED' : 'UNREGISTERED-PIC'])]),
    excelFile('Analisa', [['No.SPK', 'Tgl.SPK'], ...numbers.concat(extra).map(n => [n, '2099-01-01'])]),
    1,
  );
  await replace(['A', 'B'], 'Open');
  const january = await summary();
  assert.equal(january.totals.total_spk, 2);
  assert.equal(january.rows.find(r => r.created_by === 'MIGRATION-TEST-RENAMED').total, 1);
  assert.equal(january.rows.some(r => r.created_by === 'UNREGISTERED-PIC'), false);
  await replace(['B'], 'Close');
  await assert.rejects(() => replace(['C'], 'Open', ['MISSING']), /SPK tidak ditemukan/);
  const replaced = await summary(january.importId);
  const catalog = (await (await callApi('section_admins', { cookie: adminCookie })).json()).pics;
  assert.equal(catalog.find(p => p.created_by === 'MIGRATION-TEST-RENAMED').active, true);
  assert.ok(catalog.every(pic => pic.active), 'Registered PICs stay active without SPKs');
  assert.equal(catalog.some(p => p.created_by === 'UNREGISTERED-PIC'), false);
  assert.equal(replaced.totals.total_spk, 1);
  assert.equal(replaced.totals.open, 0);
  assert.equal(replaced.totals.daily[1], 0);
  for (const [table, key] of [['spk_headers', 'spk_code'], ['spk_analyses', 'spk_no']]) {
    const records = await q('SELECT ' + key + ' AS code FROM ' + table + ' WHERE spk_import_id=?', [january.importId]);
    assert.deepEqual(records.map(r => r.code), ['B']);
  }
  assert.equal((await summary(imported.importId)).totals.total_spk, 5);
  await q('DELETE FROM spk_imports WHERE id=?', [january.importId]);

  const deleteForm = new FormData();
  deleteForm.set('_csrf', loggedIn.csrf);
  deleteForm.set('import_id', String(imported.importId));
  const deleteResponse = await callApi('delete_import', { cookie: adminCookie, method: 'POST', fields: deleteForm });
  assert.equal(deleteResponse.status, 200);
  assert.equal((await summary()).empty, true);

  const deletePic = new FormData();
  deletePic.set('_csrf', loggedIn.csrf);
  deletePic.set('action', 'delete');
  deletePic.set('code', 'MIGRATION-TEST-RENAMED');
  assert.equal((await callApi('section_admins', { cookie: adminCookie, method: 'POST', fields: deletePic })).status, 200);

  const logoutForm = new FormData();
  logoutForm.set('_csrf', loggedIn.csrf);
  const logoutResponse = await callApi('logout', { cookie: adminCookie, method: 'POST', fields: logoutForm });
  assert.equal(logoutResponse.status, 200);
  assert.equal((await logoutResponse.json()).user, null);

  console.log('Isolated integration passed: admin login/logout, PIC create/rename/delete, Excel import/history, Summary/export, import delete, and rollback.');
} catch (error) {
  if (!created) {
    console.error('Isolated import test could not create a temporary schema. Check MySQL CREATE DATABASE permission.');
  } else {
    console.error('Isolated import test failed. The temporary schema will be removed.');
  }
  console.error(String(error?.code || 'TEST_ERROR') + ': ' + String(error?.message || 'unknown error'));
  process.exitCode = 1;
} finally {
  if (testPool) await testPool.end();
  if (created) await rootConnection.query('DROP DATABASE `' + testDatabase + '`');
  await rootConnection.end();
}
