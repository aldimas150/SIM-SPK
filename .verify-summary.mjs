import { summary } from './backend/summary.js';
import { summary as render } from './frontend/src/nativeViews.js';
const data = await summary();
const html = render({ data, user: null });
for (const label of ['Periode Data', 'Unduh CSV', 'importPicker', 'spk-detail-modal.css', 'spk-detail-modal.js', 'close-month-nav.js', 'closeMonthLabel']) console.log(label + ': ' + html.includes(label));
console.log('master PIC rows:', data.rows.length, 'empty PIC:', data.rows.filter(r => r.total === 0).length);
console.log('chart percentage details:', data.chartOpen.details.length);
