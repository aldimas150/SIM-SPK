import { tx } from '../db.js';
import {
  findActiveSectionAdminForUpdate,
  findSectionAdminForUpdate,
  findSectionNameForCreate,
  findSectionNameForSave,
  isSectionAdminCodeUsed,
  listActiveSectionAdmins,
  renameAliasTargets,
  renameCreatedBy,
  softDeleteSectionAdmin,
  updateSectionAdmin,
  upsertSectionAdmin,
  upsertSectionAdminAlias,
} from '../repositories/section-admins.js';

export async function listPics() {
  const admins = await listActiveSectionAdmins();
  const pics = admins.map(admin => ({ ...admin, active: true }));
  return { pics, sections: [...new Set(pics.map((pic) => pic.section).filter(Boolean))] };
}

export async function savePic(body) {
  const code = String(body.code || '').trim().toUpperCase();
  const newCode = String(body.new_code || '').trim().toUpperCase();
  const name = String(body.name || '').trim();
  const section = String(body.section || '').trim();

  await tx(async (connection) => {
    if (body.action === 'delete') {
      const result = await softDeleteSectionAdmin(connection, code);
      if (!result.affectedRows) throw Error('PIC tidak ditemukan');
      return;
    }

    if (!newCode || newCode.length > 100 || !name || name.length > 255 || !section || section.length > 255) {
      throw Error('Data PIC tidak valid');
    }

    if (body.action === 'create') {
      const [old] = await findSectionAdminForUpdate(connection, newCode);
      if (old && !old.is_deleted) throw Error('Kode sudah terdaftar');
      const [sameSection] = await findSectionNameForCreate(connection, section);
      const normalizedSection = sameSection?.section_name || section;
      await upsertSectionAdmin(connection, newCode, name, normalizedSection);
      return;
    }

    if (body.action !== 'save') throw Error('Aksi tidak valid');
    if (!(await findActiveSectionAdminForUpdate(connection, code)).length) throw Error('PIC tidak ditemukan');
    const [sameSection] = await findSectionNameForSave(connection, section, code);
    const normalizedSection = sameSection?.section_name || section;

    if (newCode !== code) {
      const [usage] = await isSectionAdminCodeUsed(connection, newCode);
      if (usage.used) throw Error('Kode sudah pernah digunakan');
      for (const table of ['spk_headers', 'spk_analyses']) {
        await renameCreatedBy(connection, table, newCode, code);
      }
      await renameAliasTargets(connection, newCode, code);
      await upsertSectionAdminAlias(connection, code, newCode);
    }
    await updateSectionAdmin(connection, newCode, name, normalizedSection, code);
  });

  return 'Data PIC berhasil disimpan';
}
