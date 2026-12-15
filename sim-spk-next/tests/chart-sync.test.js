import assert from 'node:assert/strict';
import test from 'node:test';
import { syncEmptyWorkflowChart } from '../src/components/charts/sync-empty-workflow-chart.js';

test('empty workflow chart follows the selected PIC and retains descending date labels', () => {
  const rows = [
    { dataset: { noWorkflow: 'true', spkDate: '2026-12-05', spkCreatedBy: 'A' } },
    { dataset: { noWorkflow: 'true', spkDate: '2026-12-05', spkCreatedBy: 'A' } },
    { dataset: { noWorkflow: 'true', spkDate: '2026-12-03', spkCreatedBy: 'B' } },
    { dataset: { noWorkflow: 'false', spkDate: '2026-12-05', spkCreatedBy: 'A' } },
  ];
  const chart = { data: { labels: [], datasets: [{ data: [] }] }, updates: 0, update() { this.updates += 1; } };
  const message = { style: {} };
  const oldWindow = globalThis.window;
  globalThis.window = { Chart: { getChart: () => chart } };
  try {
    const host = {
      querySelectorAll: () => rows,
      querySelector: (selector) => selector === '#emptyChart' ? {} : message,
    };
    const cleanup = syncEmptyWorkflowChart(host, 'A');
    assert.equal(chart.data.labels[0], 31);
    assert.equal(chart.data.labels.at(-1), 1);
    assert.equal(chart.data.datasets[0].data[26], 2);
    assert.equal(chart.data.datasets[0].data[28], 0);
    assert.equal(chart.updates, 1);
    assert.equal(message.style.display, 'none');
    cleanup();
  } finally {
    if (oldWindow === undefined) delete globalThis.window;
    else globalThis.window = oldWindow;
  }
});
