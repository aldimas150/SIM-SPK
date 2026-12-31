import { q } from '../db.js';

export function getImportsForSummary() {
  return q('SELECT * FROM spk_imports ORDER BY report_year DESC,report_month DESC,id DESC');
}

export function getPicsForSummary() {
  return q('SELECT * FROM section_admin_names ORDER BY section_name,created_by');
}

export function getAnalysisRows(importId) {
  return q(
    'SELECT a.*,h.created_by AS header_by FROM spk_analyses a LEFT JOIN spk_headers h ON h.spk_import_id=a.spk_import_id AND h.spk_code=a.spk_no WHERE a.spk_import_id=$1 ORDER BY a.id',
    [importId],
  );
}

export function getHeadersForBackdate(importId) {
  return q(
    'SELECT spk_code,created_by,raw_data FROM spk_headers WHERE spk_import_id=$1 ORDER BY id',
    [importId],
  );
}
