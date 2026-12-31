import XLSX from 'xlsx';
import { value, date, metrics } from '../../calculations/spk-metrics.js';
import { tx } from '../db.js';
import {
  clearImportRows,
  completeImport,
  getCodeAliases,
  upsertAnalysis,
  upsertHeader,
  upsertImport,
} from '../repositories/imports.js';

function read(file, maxMegabytes) {
  if (!file || file.size > maxMegabytes * 1048576 || !/\.xlsx?$/i.test(file.originalname)) {
    throw Error('File Excel tidak valid atau melebihi batas ukuran');
  }
  const workbook = XLSX.read(file.buffer, { type: 'buffer' });
  const sheet = workbook.Sheets[workbook.SheetNames[0]];
  const rows = XLSX.utils.sheet_to_json(sheet, { header: 1, raw: true, defval: null, blankrows: false });
  const keys = (rows.shift() || []).map((value) => String(value ?? '').trim().toLowerCase().replace(/\s+/g, ' '));
  // Pine repeats Kode Bagian three times. Keep the last value under the legacy key.
  const sectionColumns = keys.flatMap((key, i) => key === 'kode bagian' ? [i] : []);
  sectionColumns.slice(0, -1).forEach((index, i) => {
    keys[index] = 'kode bagian ' + (i + 1);
  });
  return rows
    .map((row) => Object.fromEntries(keys.map((key, index) => [key, row[index] ?? null]).filter(([key]) => key)))
    .filter((row) => Object.values(row).some((value) => value != null && value !== ''));
}

export async function ingest(headerFile, analysisFile, userId) {
  const headerRows = read(headerFile, 20);
  const analysisRows = read(analysisFile, 50);
  if (!headerRows.length || !analysisRows.length) throw Error('File kosong');
  if (!headerRows.some(row => value(row, 'kode spk', 'kode_spk'))) throw Error('Kode SPK tidak ditemukan pada Header');
  if (!analysisRows.some(row => value(row, 'no.spk', 'no spk', 'no_spk'))) throw Error('No.SPK tidak ditemukan pada Analisa');

  const latestDate = analysisRows
    .map((row) => date(value(row, 'tgl.spk', 'tgl spk', 'tgl_spk')))
    .filter(Boolean)
    .sort()
    .at(-1);
  if (!latestDate) throw Error('Tanggal periode tidak valid');

  return tx(async (connection) => {
    const aliases = new Map((await getCodeAliases(connection)).map((row) => [row.old_code, row.new_code]));
    const importResult = await upsertImport(connection, [
      Number(latestDate.slice(0, 4)),
      Number(latestDate.slice(5, 7)),
      headerFile.originalname,
      analysisFile.originalname,
      userId,
    ]);
    const importId = importResult.rows[0].id;
    // The period upsert locks this import until the replacement commits or rolls back.
    await clearImportRows(connection, importId);
    const headersByCode = new Map();

    for (const row of headerRows) {
      const code = String(value(row, 'kode spk', 'kode_spk') ?? '').trim();
      if (!code) continue;
      const status = value(row, 'spk status', 'spk_status');
      let createdBy = String(value(row, 'created by', 'created_by') ?? '').trim().toUpperCase();
      const seenAliases = new Set();
      while (aliases.has(createdBy) && !seenAliases.has(createdBy)) {
        seenAliases.add(createdBy);
        createdBy = aliases.get(createdBy);
      }
      headersByCode.set(code.toLowerCase(), { status, createdBy });
      await upsertHeader(connection, [
        importId,
        code,
        value(row, 'nama mandor', 'nama_mandor'),
        status,
        createdBy || null,
        JSON.stringify(row),
      ]);
    }

    for (const row of analysisRows) {
      const number = String(value(row, 'no.spk', 'no spk', 'no_spk') ?? '').trim();
      if (!number) continue;
      const header = headersByCode.get(number.toLowerCase());
      if (!header) throw Error('SPK tidak ditemukan pada Header: ' + number);
      row['no.spk'] = number;
      row['tgl.spk'] = value(row, 'tgl.spk', 'tgl spk', 'tgl_spk');
      const spkDate = date(row['tgl.spk']);
      const status = header.status;
      const supplied = [
        value(row, 'tepat waktu'),
        value(row, '3-7 hari', '3 - 7 hari'),
        value(row, '>7 hari', '> 7 hari', 'lebih dari 7 hari'),
      ];
      const calculated = metrics(row, status);
      const categories = supplied.every(v => v == null)
        ? [calculated.tepat_waktu, calculated.tiga_tujuh_hari, calculated.lebih_tujuh_hari]
        : supplied.map(v => Math.trunc(Number(v) || 0));
      await upsertAnalysis(connection, [
        importId,
        number,
        value(row, 'bagian'),
        value(row, 'nama'),
        spkDate,
        spkDate ? Number(spkDate.slice(8)) : null,
        status,
        header.createdBy || null,
        +(String(status).trim().toLowerCase() !== 'close'),
        ...categories,
        JSON.stringify(row),
      ]);
    }

    await completeImport(connection, [headerRows.length, analysisRows.length, importId]);
    return 'Import berhasil. Header: ' + headerRows.length + ' baris, Analisa: ' + analysisRows.length + ' baris.';
  });
}
