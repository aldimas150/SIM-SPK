import * as XLSX from 'xlsx';
export function calculateBackdate(workbook) {
 const h=workbook.Sheets.Header, s=workbook.Sheets.Sheet2;
 if(!h||!s) throw new Error('File harus memiliki sheet Header dan Sheet2.');
 const cell=(sheet,r,c)=>sheet[XLSX.utils.encode_cell({r,c})]?.v;
 const key=v=>String(v??'').toLowerCase();
 const maps=[new Map(),new Map()];
 const details=[];
 const end=XLSX.utils.decode_range(h['!ref']).e.r;
 for(let r=1;r<=end;r++){
  const code=cell(h,r,1); if(!code) continue;
  const a=cell(h,r,0), l=cell(h,r,11);
  if(typeof a!=='number'||typeof l!=='number'||!Number.isFinite(a)||!Number.isFinite(l)) throw new Error(`Tanggal Excel tidak valid pada Header baris ${r+1}.`);
  const d=l-a, flags=[1,Number(d!==0&&d>-1&&d<3),Number(d<8&&d>2),Number(d>7),Number(l>a)];
  const user=cell(h,r,10), section=cell(h,r,5);
  [user,section].forEach((v,i)=>{const k=key(v), prev=maps[i].get(k)||[0,0,0,0,0]; maps[i].set(k,prev.map((x,j)=>x+flags[j]));});
  if(flags[4]) details.push({code,user,section,date:XLSX.SSF.format('dd/mm/yyyy',a),created:XLSX.SSF.format('dd/mm/yyyy',l),days:d});
 }
 const admin=[], sections=[];
 const last=XLSX.utils.decode_range(s['!ref']).e.r;
 let group=0;
 for(let r=1;r<=last;r++){
  const a=cell(s,r,0), b=cell(s,r,1);
  if(a==='Bagian'&&b==='Sub Dept Head'){group=1;continue;}
  if(!a||!b)continue;
  const v=maps[group].get(key(group?a:b))||[0,0,0,0,0];
  (group?sections:admin).push({labels:group?[a,b]:[a,b,cell(s,r,2)],values:v,ratio:v[0]?v[4]/v[0]:null});
 }
 return {admin,sections,details};
}
