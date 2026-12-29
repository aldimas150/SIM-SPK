import {
  getHeadersForBackdate,
  getImportsForSummary,
  getPicsForSummary,
} from '../repositories/summary.js';
import { findImportForPeriod } from './summary.js';
import { calculateBackdateFromRecords } from '../../calculations/spk-backdate.js';

export async function backdate(importId = null, period = null) {
  const imports = await getImportsForSummary();
  const hasPeriod = Boolean(period && (period.year != null || period.month != null));
  const year = Number(period?.year);
  const month = Number(period?.month);

  if (hasPeriod && (!Number.isInteger(year) || year < 1900 || !Number.isInteger(month) || month < 1 || month > 12)) {
    throw new Error('Periode tidak valid');
  }
  if (!imports.length) return { empty: true };

  const chosen = importId
    ? imports.find((item) => String(item.id) === String(importId))
    : hasPeriod
      ? findImportForPeriod(imports, year, month)
      : imports[0];

  if (!chosen) {
    if (hasPeriod && !importId) return { empty: true, requestedPeriod: { year, month } };
    throw new Error('Periode tidak ditemukan');
  }

  const [headers, pics] = await Promise.all([
    getHeadersForBackdate(chosen.id),
    getPicsForSummary(),
  ]);
  const result = calculateBackdateFromRecords(headers, pics);

  return {
    ...result,
    importId: chosen.id,
    currentImport: {
      id: chosen.id,
      report_year: chosen.report_year,
      report_month: chosen.report_month,
      updated_at: chosen.updated_at,
    },
    monthLabel: new Intl.DateTimeFormat('id-ID', {
      month: 'long',
      year: 'numeric',
      timeZone: 'UTC',
    }).format(new Date(Date.UTC(chosen.report_year, chosen.report_month - 1, 1))),
  };
}
