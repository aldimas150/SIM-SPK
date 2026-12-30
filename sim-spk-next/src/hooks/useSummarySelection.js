export function bindSummarySelection(host, setSelectedUser, setSelectedDate) {
  const matrix = host.querySelector('#activityMatrix');
  if (!matrix) return () => {};

  const select = (event) => {
    const target = event.target instanceof Element ? event.target : null;
    if (!target) return;
    const nameButton = target.closest('.pic-detail-trigger');
    const openCell = target.closest('td.open');
    const dayButton = target.closest('.day-cell-btn');
    const totalDay = target.closest('tfoot [data-day]');
    if (totalDay) {
      const dayNumber = Number(totalDay.dataset.day);
      const date = host.querySelectorAll('thead .day-head[data-date]')[dayNumber - 1]?.dataset.date;
      setSelectedUser(null);
      setSelectedDate(date || null);
      return;
    }
    if (!nameButton && !openCell && !dayButton) return;
    const row = (nameButton || openCell || dayButton).closest('tr[data-created-by]');
    if (!row) return;
    const createdBy = row.dataset.createdBy === '__empty__' ? '' : row.dataset.createdBy;
    const name = (nameButton?.textContent || row.querySelector('.name')?.textContent || '').trim();
    const section = (row.dataset.section || '').trim();
    setSelectedUser({ createdBy, name, section });
    setSelectedDate(dayButton?.dataset.date || null);
  };

  const reset = () => {
    setSelectedUser(null);
    setSelectedDate(null);
  };
  matrix.addEventListener('click', select);
  host.querySelector('#resetOpenDetail')?.addEventListener('click', reset);
  return () => {
    matrix.removeEventListener('click', select);
    host.querySelector('#resetOpenDetail')?.removeEventListener('click', reset);
  };
}
