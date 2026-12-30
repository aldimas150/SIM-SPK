import assert from 'node:assert/strict';
import test from 'node:test';
import { bindSummarySelection } from '../src/hooks/useSummarySelection.js';

test('PIC selection keeps the click-to-detail behavior and removes handlers on cleanup', () => {
  const previousElement = globalThis.Element;
  class TestElement { constructor() { this.textContent = 'Eka'; } }
  globalThis.Element = TestElement;
  try {
    const row = { dataset: { createdBy: 'PIC-1', section: 'Produksi' }, querySelector: () => ({ textContent: 'Eka' }) };
    const nameButton = new TestElement();
    nameButton.closest = (selector) => selector === 'tr[data-created-by]' ? row : null;
    const target = new TestElement();
    target.closest = (selector) => selector === '.pic-detail-trigger' ? nameButton
      : selector === 'td.open' || selector === '.day-cell-btn' || selector === 'tfoot [data-day]' ? null
        : selector === 'tr[data-created-by]' ? row : null;
    const matrix = { addEventListener(_type, listener) { this.listener = listener; }, removeEventListener() { this.listener = null; } };
    const reset = { addEventListener(_type, listener) { this.listener = listener; }, removeEventListener() { this.listener = null; } };
    const host = { querySelector: (selector) => selector === '#activityMatrix' ? matrix : reset };
    let selectedUser;
    let selectedDate = 'previous';
    const cleanup = bindSummarySelection(host, (value) => { selectedUser = value; }, (value) => { selectedDate = value; });
    matrix.listener({ target });
    assert.deepEqual(selectedUser, { createdBy: 'PIC-1', name: 'Eka', section: 'Produksi' });
    assert.equal(selectedDate, null);
    cleanup();
    assert.equal(matrix.listener, null);
    assert.equal(reset.listener, null);
  } finally {
    if (previousElement === undefined) delete globalThis.Element;
    else globalThis.Element = previousElement;
  }
});
