import { countImports, deleteImportById, findImportPage } from '../repositories/imports.js';
import { ingest } from './excel.js';

export async function listImports(pageValue = 1) {
  const page = Math.max(1, Math.min(100000, parseInt(pageValue, 10) || 1));
  const per = 10;
  const total = await countImports();
  const imports = await findImportPage(per, (page - 1) * per);
  return { pg: page, per, total, imports };
}

export async function importFiles(headerFile, analysisFile, userId) {
  return ingest(headerFile, analysisFile, userId);
}

export async function deleteImport(importId) {
  const result = await deleteImportById(importId);
  return result.affectedRows > 0;
}
