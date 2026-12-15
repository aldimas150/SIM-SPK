import { isDeepStrictEqual } from 'node:util';
import { db as oldDb } from '../../backend/db.js';
import { summary as oldSummary } from '../../backend/summary.js';
import { db as nextDb } from '../src/lib/server/db.js';
import { summary as nextSummary } from '../src/lib/server/services/summary.js';

try {
  const [before, after] = await Promise.all([oldSummary(), nextSummary()]);
  if (!isDeepStrictEqual(before, after)) {
    console.error('Summary parity failed. The legacy and Next service DTOs differ.');
    process.exitCode = 1;
  } else {
    console.log('Summary parity passed: legacy and Next DTOs match.');
    console.log(JSON.stringify({
      importId: after.importId,
      period: after.currentImport ? String(after.currentImport.report_year) + '-' + String(after.currentImport.report_month).padStart(2, '0') : null,
      total: after.totals?.total_spk,
      open: after.totals?.open,
      closed: after.totals?.closed,
      openPercent: after.totals?.pct_open,
      leadTimeDays: after.totals?.lead_time_spk,
      picRows: after.rows?.length,
      openDetailRows: after.detailRows?.length,
    }));
  }
} catch (error) {
  console.error('Summary parity could not complete. Check the local MySQL connection and active import.');
  process.exitCode = 1;
} finally {
  await Promise.allSettled([oldDb.end(), nextDb.end()]);
}
