/**
 * Read-only chart projections of /api/backdate. Every figure comes from the
 * same Header-derived detail rows / summary groups shown in the tables.
 */
const numeric = (value) => {
  const result = Number(value);
  return Number.isFinite(result) ? result : 0;
};

export function buildBackdateChartData(data = {}) {
  const details = Array.isArray(data.details) ? data.details : [];
  const total = Math.max(0, numeric(data.total));
  const backdate = details.filter((item) => numeric(item.days) > 0).length;
  const categories = [0, 0, 0];
  let totalDays = 0;

  for (const item of details) {
    const days = numeric(item.days);
    if (days <= 0) continue;
    totalDays += days;
    if (days < 3) categories[0] += 1;
    else if (days <= 7) categories[1] += 1;
    else categories[2] += 1;
  }

  const toGroups = (rows, kind) => (Array.isArray(rows) ? rows : [])
    .map((row) => {
      const values = Array.isArray(row.values) ? row.values : [];
      const groupTotal = Math.max(0, numeric(values[0]));
      const groupBackdate = Math.max(0, numeric(values[4]));
      const name = String(row.labels?.[0] ?? '—').trim() || '—';
      const code = kind === 'admin' ? String(row.labels?.[1] ?? '').trim() : '';
      return {
        name,
        code,
        total: groupTotal,
        backdate: groupBackdate,
        percent: groupTotal ? (groupBackdate / groupTotal) * 100 : 0,
      };
    })
    .filter((row) => row.total > 0 && row.backdate > 0)
    .sort((a, b) =>
      (kind === 'section' ? b.percent - a.percent : 0) ||
      b.backdate - a.backdate || a.name.localeCompare(b.name, 'id'));

  const admins = toGroups(data.admin, 'admin');
  const sectionGroups = toGroups(data.sections, 'section');
  const duplicateNames = new Set();
  const seen = new Map();
  for (const row of admins) {
    const key = row.name.toLocaleLowerCase('id');
    seen.set(key, (seen.get(key) || 0) + 1);
  }
  for (const [name, count] of seen) if (count > 1) duplicateNames.add(name);

  return {
    total,
    backdate,
    percent: total ? (backdate / total) * 100 : 0,
    averageDays: backdate ? totalDays / backdate : 0,
    categories: categories.map((count, index) => ({ count, index }))
      .sort((a, b) => b.count - a.count),
    admins: admins.slice(0, 10).map((row) => ({
      ...row,
      label: duplicateNames.has(row.name.toLocaleLowerCase('id')) && row.code
        ? `${row.name} (${row.code})`
        : row.name,
    })),
    adminCount: admins.length,
    sections: sectionGroups.slice(0, 10).map((row) => ({ ...row, label: row.name })),
    sectionCount: sectionGroups.length,
  };
}
