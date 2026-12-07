import {summary} from './backend/summary.js';
const d=await summary(); const picOpen=d.rows.reduce((a,r)=>a+r.open,0),picTotal=d.rows.reduce((a,r)=>a+r.total,0),dayOpen=Object.values(d.totals.daily).reduce((a,n)=>a+n,0);
console.log(JSON.stringify({month:d.monthLabel,pics:d.rows.length,reportOpen:d.totals.open,picOpen,unmappedOpen:d.totals.open-picOpen,reportTotal:d.totals.total_spk,picTotal,unmappedTotal:d.totals.total_spk-picTotal,dailyOpen:dayOpen,detailOpen:d.detailRows.length}));
