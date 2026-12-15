const escapeCsv = value => `"${String(value ?? '').replace(/^[=+@-]/, "'$&").replaceAll('"', '""')}"`;

const formatPercent = value => `${Number(value || 0).toLocaleString('id-ID', {
  minimumFractionDigits: 1,
  maximumFractionDigits: 1,
})}%`;

const sum = (rows, key) => rows.reduce((total, row) => total + Number(row[key] || 0), 0);

export function createCsv(data) {
  if (!data || data.empty || !data.currentImport) throw Error('Data Summary tidak tersedia untuk export.');

  const { rows = [], totals = {}, monthDays, monthLabel } = data;
  const days = Number(monthDays);
  if (!Number.isInteger(days) || days < 1 || days > 31) throw Error('Jumlah hari periode Summary tidak valid.');

  const orderedRows = [...rows].sort((a, b) =>
    Number(b.open || 0) - Number(a.open || 0) ||
    String(a.nama || '').localeCompare(String(b.nama || ''), 'id'),
  );
  const dayTotals = Array.from({ length: days }, (_, index) =>
    orderedRows.reduce((total, row) => total + Number(row.daily?.[index + 1] || 0), 0),
  );
  const csvRows = [
    ['Summary Monitoring SPK', monthLabel],
    [],
    ['Total SPK', totals.total_spk],
    ['SPK Open', totals.open],
    ['SPK Close', totals.closed],
    ['Persentase Open', formatPercent(totals.pct_open)],
    [],
    ['Nama', 'Bagian', 'SPK Open', ...Array.from({ length: days }, (_, index) => index + 1), 'Total SPK'],
    ...orderedRows.map(row => [
      row.nama,
      row.bagian,
      row.open,
      ...Array.from({ length: days }, (_, index) => Number(row.daily?.[index + 1] || 0)),
      row.total,
    ]),
    ['Jumlah', '', sum(orderedRows, 'open'), ...dayTotals, sum(orderedRows, 'total')],
  ];

  return '\uFEFF' + csvRows.map(row => row.map(escapeCsv).join(',')).join('\r\n');
}

export function exportFilename(year, month) {
  return `Summary-Monitoring-SPK-${year}-${String(month).padStart(2, '0')}.csv`;
}
