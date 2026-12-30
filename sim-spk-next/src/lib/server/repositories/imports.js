import { q } from '../db.js';

export async function countImports() {
  const [{ total }] = await q('SELECT COUNT(*) total FROM spk_imports');
  return Number(total);
}

export function findImportPage(perPage, offset) {
  return q('SELECT * FROM spk_imports ORDER BY report_year DESC,report_month DESC,id DESC LIMIT ? OFFSET ?', [perPage, offset]);
}

export function deleteImportById(id) {
  return q('DELETE FROM spk_imports WHERE id=?', [Number(id) || 0]);
}

export function getCodeAliases(connection) {
  return q('SELECT * FROM section_admin_code_aliases', [], connection);
}

export function upsertImport(connection, values) {
  return q(
    "INSERT INTO spk_imports(report_year,report_month,header_filename,analisa_filename,uploaded_by,status) VALUES(?,?,?,?,?,'processing') ON DUPLICATE KEY UPDATE id=LAST_INSERT_ID(id),header_filename=VALUES(header_filename),analisa_filename=VALUES(analisa_filename),uploaded_by=VALUES(uploaded_by),status='processing'",
    values,
    connection,
  );
}

export async function clearImportRows(connection, importId) {
  await q('DELETE FROM spk_analyses WHERE spk_import_id=?', [importId], connection);
  await q('DELETE FROM spk_headers WHERE spk_import_id=?', [importId], connection);
}

export function upsertHeader(connection, values) {
  return q(
    'INSERT INTO spk_headers(spk_import_id,spk_code,mandor_name,spk_status,created_by,raw_data) VALUES(?,?,?,?,?,?) ON DUPLICATE KEY UPDATE mandor_name=VALUES(mandor_name),spk_status=VALUES(spk_status),created_by=VALUES(created_by),raw_data=VALUES(raw_data)',
    values,
    connection,
  );
}

export function upsertAnalysis(connection, values) {
  return q(
    'INSERT INTO spk_analyses(spk_import_id,spk_no,bagian,nama,tgl_spk,spk_day,spk_status,created_by,is_open,tepat_waktu,tiga_tujuh_hari,lebih_tujuh_hari,spk_count,raw_data) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,1,?) ON DUPLICATE KEY UPDATE bagian=VALUES(bagian),nama=VALUES(nama),tgl_spk=VALUES(tgl_spk),spk_day=VALUES(spk_day),spk_status=VALUES(spk_status),created_by=VALUES(created_by),is_open=VALUES(is_open),tepat_waktu=VALUES(tepat_waktu),tiga_tujuh_hari=VALUES(tiga_tujuh_hari),lebih_tujuh_hari=VALUES(lebih_tujuh_hari),raw_data=VALUES(raw_data)',
    values,
    connection,
  );
}

export function completeImport(connection, values) {
  return q("UPDATE spk_imports SET header_count=?,analisa_count=?,status='processed' WHERE id=?", values, connection);
}
