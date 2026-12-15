export function syncEmptyWorkflowChart(host, selectedUserCode) {
  const rows = [...host.querySelectorAll('#openSpkDetail tbody tr[data-spk-created-by]')];
  const workflowMessage = host.querySelector('#emptyWorkflowMessage');
  const normalize = (value) => String(value || '').trim().toLocaleLowerCase('id');
  const workflowRows = rows.filter((row) =>
    row.dataset.noWorkflow === 'true' && row.dataset.spkDate &&
    (selectedUserCode === null || normalize(row.dataset.spkCreatedBy) === normalize(selectedUserCode)),
  );
  if (workflowMessage) workflowMessage.style.display = workflowRows.length ? 'none' : 'grid';
  const chartLabels = Array.from({ length: 31 }, (_, index) => 31 - index);
  const chartValues = chartLabels.map((day) =>
    workflowRows.filter((row) => Number(row.dataset.spkDate.slice(-2)) === day).length,
  );
  let attempts = 0;
  let timer;
  const updateChart = () => {
    const chart = window.Chart?.getChart(host.querySelector('#emptyChart'));
    if (chart) {
      chart.data.labels = chartLabels;
      chart.data.datasets[0].data = chartValues;
      chart.update();
      return;
    }
    if (attempts++ < 40) timer = setTimeout(updateChart, 50);
  };
  updateChart();
  return () => clearTimeout(timer);
}
