// Efek halus untuk halaman summary: count-up KPI, baris bertahap, fade saat filter.
const reduceMotion=()=>window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

// "6.731" -> 6731 ; "17,0" -> 17 (dengan 1 desimal)
const parseId=text=>{
  const clean=text.trim();
  const decimals=(clean.split(',')[1]||'').length;
  const value=Number(clean.replace(/\./g,'').replace(',','.'));
  return Number.isFinite(value)?{value,decimals}:null;
};

function countUpKpis(host,duration=900){
  const frames=[];
  host.querySelectorAll('.kpi-value').forEach(el=>{
    const node=[...el.childNodes].find(n=>n.nodeType===3&&n.textContent.trim());
    if(!node)return;
    const parsed=parseId(node.textContent);
    if(!parsed||parsed.value===0)return;
    const {value,decimals}=parsed;
    const fmt=new Intl.NumberFormat('id-ID',{minimumFractionDigits:decimals,maximumFractionDigits:decimals});
    const final=node.textContent;
    const t0=performance.now();
    let raf;
    const tick=now=>{
      // berhenti kalau skrip lain sudah mengganti angkanya (mis. saat filter)
      if(!node.isConnected||node.textContent!==(node.__last??final))return;
      const p=Math.min((now-t0)/duration,1);
      const eased=1-Math.pow(1-p,3);
      node.__last=p<1?fmt.format(value*eased):final;
      node.textContent=node.__last;
      if(p<1)raf=requestAnimationFrame(tick);
    };
    node.textContent=fmt.format(0);node.__last=node.textContent;
    raf=requestAnimationFrame(tick);
    frames.push(()=>cancelAnimationFrame(raf));
  });
  return()=>frames.forEach(stop=>stop());
}

function staggerRows(host){
  const matrix=host.querySelector('#activityMatrix');
  if(!matrix)return()=>{};
  matrix.querySelectorAll('tbody tr').forEach((row,i)=>row.style.setProperty('--row',Math.min(i,14)));
  matrix.classList.add('smooth-enter');
  // lepas class setelah selesai supaya urutan ulang/filter tidak memutar animasi lagi
  const timer=setTimeout(()=>{
    matrix.classList.remove('smooth-enter');
    matrix.querySelectorAll('tbody tr').forEach(row=>row.style.removeProperty('--row'));
  },1400);
  return()=>clearTimeout(timer);
}

// Baris yang tadinya hidden lalu muncul lagi -> fade in
function fadeRevealedRows(host){
  const observer=new MutationObserver(records=>{
    for(const r of records){
      const row=r.target;
      if(row.tagName!=='TR'||row.hidden||r.oldValue===null)continue;
      row.classList.remove('smooth-reveal');
      void row.offsetWidth; // restart animasi
      row.classList.add('smooth-reveal');
      row.addEventListener('animationend',()=>row.classList.remove('smooth-reveal'),{once:true});
    }
  });
  observer.observe(host,{subtree:true,attributes:true,attributeFilter:['hidden'],attributeOldValue:true});
  return()=>observer.disconnect();
}

export function enhanceSummary(host){
  if(!host||reduceMotion())return()=>{};
  const cleanups=[countUpKpis(host),staggerRows(host),fadeRevealedRows(host)];
  return()=>cleanups.forEach(fn=>fn());
}
