import { q } from '../db.js';

export function listActiveSectionAdmins() {
  return q('SELECT created_by,display_name,section_name AS section FROM section_admin_names WHERE is_deleted=0 ORDER BY section_name,created_by');
}

export function softDeleteSectionAdmin(connection, code) {
  return q('UPDATE section_admin_names SET is_deleted=1 WHERE created_by=$1 AND is_deleted=0', [code], connection);
}

export function findSectionAdminForUpdate(connection, code) {
  return q('SELECT * FROM section_admin_names WHERE created_by=$1 FOR UPDATE', [code], connection);
}

export function findActiveSectionAdminForUpdate(connection, code) {
  return q('SELECT created_by FROM section_admin_names WHERE created_by=$1 AND is_deleted=0 FOR UPDATE', [code], connection);
}

export function findSectionNameForCreate(connection, section) {
  return q('SELECT section_name FROM section_admin_names WHERE LOWER(TRIM(section_name))=LOWER($1) AND is_deleted=0 ORDER BY section_name LIMIT 1 FOR UPDATE', [section], connection);
}

export function findSectionNameForSave(connection, section, code) {
  return q('SELECT section_name FROM section_admin_names WHERE LOWER(TRIM(section_name))=LOWER($1) AND created_by<>$2 AND is_deleted=0 ORDER BY section_name LIMIT 1 FOR UPDATE', [section, code], connection);
}

export function upsertSectionAdmin(connection, code, name, section) {
  return q('INSERT INTO section_admin_names(created_by,display_name,section_name) VALUES($1,$2,$3) ON CONFLICT (created_by) DO UPDATE SET display_name=EXCLUDED.display_name,section_name=EXCLUDED.section_name,is_deleted=0', [code, name, section], connection);
}

export function isSectionAdminCodeUsed(connection, code) {
  return q('SELECT (EXISTS(SELECT 1 FROM section_admin_names WHERE created_by=$1) OR EXISTS(SELECT 1 FROM section_admin_code_aliases WHERE old_code=$2) OR EXISTS(SELECT 1 FROM spk_headers WHERE UPPER(TRIM(created_by))=$3) OR EXISTS(SELECT 1 FROM spk_analyses WHERE UPPER(TRIM(created_by))=$4)) used', [code, code, code, code], connection);
}

export function renameCreatedBy(connection, table, newCode, oldCode) {
  if (!['spk_headers', 'spk_analyses'].includes(table)) throw new Error('Tabel perubahan PIC tidak valid');
  return q('UPDATE ' + table + ' SET created_by=$1 WHERE UPPER(TRIM(created_by))=$2', [newCode, oldCode], connection);
}

export function renameAliasTargets(connection, newCode, oldCode) {
  return q('UPDATE section_admin_code_aliases SET new_code=$1 WHERE new_code=$2', [newCode, oldCode], connection);
}

export function upsertSectionAdminAlias(connection, oldCode, newCode) {
  return q('INSERT INTO section_admin_code_aliases(old_code,new_code) VALUES($1,$2) ON CONFLICT (old_code) DO UPDATE SET new_code=EXCLUDED.new_code', [oldCode, newCode], connection);
}

export function updateSectionAdmin(connection, newCode, name, section, oldCode) {
  return q('UPDATE section_admin_names SET created_by=$1,display_name=$2,section_name=$3 WHERE created_by=$4', [newCode, name, section, oldCode], connection);
}
