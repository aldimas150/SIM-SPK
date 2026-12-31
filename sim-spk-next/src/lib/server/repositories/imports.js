import { q } from '../db.js';

export async function countImports() {
  const [{ total }] = await q('SELECT COUNT(*) total FROM spk_imports');
  return Number(total);
}

export function findImportPage(perPage, offset) {
  return q('SELECT * FROM spk_imports ORDER BY report_year DESC,report_month DESC,id DESC LIMIT $1 OFFSET $2', [perPage, offset]);
}

export function deleteImportById(id) {
  return q('DELETE FROM spk_imports WHERE id=$1', [Number(id) || 0]);
}

export function getCodeAliases(connection) {
  return q('SELECT * FROM section_admin_code_aliases', [], connection);
}

export function upsertImport(connection, values) {
  return q(
    "INSERT INTO spk_imports(report_year,report_month,header_filename,analisa_filename,uploaded_by,status) VALUES($1,$2,$3,$4,$5,'processing') ON CONFLICT (report_year,report_month) DO UPDATE SET header_filename=EXCLUDED.header_filename,analisa_filename=EXCLUDED.analisa_filename,uploaded_by=EXCLUDED.uploaded_by,status='processing' RETURNING id",
    values,
    connection,
  );
}

export async function clearImportRows(connection, importId) {
  await q('DELETE FROM spk_analyses WHERE spk_import_id=$1', [importId], connection);
  await q('DELETE FROM spk_headers WHERE spk_import_id=$1', [importId], connection);
}

export function upsertHeader(connection, values) {
  return q(
    'INSERT INTO spk_headers(spk_import_id,spk_code,mandor_name,spk_status,created_by,raw_data) VALUES($1,$2,$3,$4,$5,$6) ON CONFLICT (spk_import_id,spk_code) DO UPDATE SET mandor_name=EXCLUDED.mandor_name,spk_status=EXCLUDED.spk_status,created_by=EXCLUDED.created_by,raw_data=EXCLUDED.raw_data',
    values,
    connection,
  );
}

export function upsertAnalysis(connection, values) {
  return q(
    'INSERT INTO spk_analyses(spk_import_id,spk_no,bagian,nama,tgl_spk,spk_day,spk_status,created_by,is_open,tepat_waktu,tiga_tujuh_hari,lebih_tujuh_hari,spk_count,raw_data) VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,1,$13) ON CONFLICT (spk_import_id,spk_no) DO UPDATE SET bagian=EXCLUDED.bagian,nama=EXCLUDED.nama,tgl_spk=EXCLUDED.tgl_spk,spk_day=EXCLUDED.spk_day,spk_status=EXCLUDED.spk_status,created_by=EXCLUDED.created_by,is_open=EXCLUDED.is_open,tepat_waktu=EXCLUDED.tepat_waktu,tiga_tujuh_hari=EXCLUDED.tiga_tujuh_hari,lebih_tujuh_hari=EXCLUDED.lebih_tujuh_hari,raw_data=EXCLUDED.raw_data',
    values,
    connection,
  );
}

export function completeImport(connection, values) {
  return q("UPDATE spk_imports SET header_count=$1,analisa_count=$2,status='processed' WHERE id=$3", values, connection);
}
