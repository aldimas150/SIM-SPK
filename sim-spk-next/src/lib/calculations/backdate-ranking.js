export function filterBackdateDetails(rows = [], selection, query = '') {
  const search = query.trim().toLowerCase();
  const key = value => String(value).trim().toUpperCase();
  return rows.filter(row => {
    if (selection && key(row[selection.field]) !== key(selection.value)) return false;
    return !search || Object.values(row).join(' ').toLowerCase().includes(search);
  });
}

export function rankBackdateTables(report) {
  if (!report || report.empty) return report;
  const rankGroups = rows => [...rows].sort((a, b) =>
    b.values[4] - a.values[4] || a.labels[0].localeCompare(b.labels[0], 'id'));
  return {
    ...report,
    sections: rankGroups(report.sections),
    admin: rankGroups(report.admin),
    details: [...report.details].sort((a, b) =>
      b.days - a.days || a.code.localeCompare(b.code, 'id')),
  };
}
