import {summary as getSummary} from './backend/summary.js';
import {summary as renderSummary} from './frontend/src/nativeViews.js';
const data=await getSummary();const html=renderSummary({data,user:null});
const h=html.indexOf('<h1>Monitoring SPK</h1>'),k=html.indexOf('class="kpi-grid"',h),m=html.indexOf('matrixTitle',h);
console.log('Period text absent:',!html.includes('Bulan laporan:'));
console.log('Period card absent:',!html.includes('period-form')&&!html.includes('importPicker'));
console.log('KPI follows heading before monitoring table:',h>=0&&k>h&&m>k);
