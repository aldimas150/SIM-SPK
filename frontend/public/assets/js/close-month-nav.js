(function(){
  const periods=window.__spkPeriods||[];
  let selectedPeriod=periods.find(item=>String(item.id)===String(window.__spkCurrentImport));
  const label=document.getElementById('closeMonthLabel');
  const chart=window.Chart?.getChart('classChart');
  const message=document.getElementById('closeEmptyMessage');
  const buttons=[...document.querySelectorAll('[data-month-step]')];
  const keys=['tepat_waktu','tiga_tujuh_hari','lebih_tujuh_hari'];
  if(!selectedPeriod||!label||!chart)return;

  const summaryTargets=[
    {element:document.getElementById('closeSummaryOnTime'),prefix:'Tepat waktu: '},
    {element:document.getElementById('closeSummaryThreeToSeven'),prefix:'3–7 hari: '},
    {element:document.getElementById('closeSummaryOverSeven'),prefix:'>7 hari: '}
  ];
  const formatPercent=value=>(Number(value)||0).toFixed(1).replace('.',',')+'%';
  const formatPeriod=(year,month)=>new Intl.DateTimeFormat('id-ID',{month:'long',year:'numeric',timeZone:'UTC'}).format(new Date(Date.UTC(year,month-1,1)));
  const hasChartData=data=>keys.some(key=>(data?.chartClasses?.[key]||[]).some(value=>Number(value)>0));
  const chartLabelsFor=data=>{
    const labels=data?.chartClasses?.labels||[];
    const identities=(data?.rows||[]).map(row=>row.created_by);
    const normalize=value=>String(value||'').trim().toLocaleLowerCase('id');
    const counts=new Map();
    labels.forEach(value=>{const key=normalize(value);counts.set(key,(counts.get(key)||0)+1)});
    return labels.map((value,index)=>counts.get(normalize(value))>1?value+' · '+(identities[index]||'ID tidak tersedia'):value);
  };
  const setEmptyState=hasData=>{if(message)message.hidden=hasData};
  const setSummary=totals=>{
    const values=[totals?.pct_tepat_waktu,totals?.pct_tiga_tujuh_hari,totals?.pct_lebih_tujuh_hari];
    summaryTargets.forEach((item,index)=>{
      if(!item.element)return;
      const textNode=[...item.element.childNodes].find(node=>node.nodeType===3);
      if(textNode)textNode.nodeValue=item.prefix+formatPercent(values[index]);
      else item.element.appendChild(document.createTextNode(item.prefix+formatPercent(values[index])));
    });
  };
  const showChartData=data=>{
    const hasData=hasChartData(data);
    const chartClasses=data?.chartClasses||{};
    chart.data.labels=hasData?chartLabelsFor(data):[];
    keys.forEach((key,index)=>{chart.data.datasets[index].data=hasData?(chartClasses[key]||[]):[]});
    setSummary(data?.totals);
    setEmptyState(hasData);
    chart.update();
  };
  const paint=()=>{label.textContent=selectedPeriod.label||formatPeriod(selectedPeriod.year,selectedPeriod.month)};
  let isLoading=false;
  paint();
  const initialHasData=chart.data.datasets.some(dataset=>dataset.data.some(value=>Number(value)>0));
  if(!initialHasData){chart.data.labels=[];chart.data.datasets.forEach(dataset=>{dataset.data=[]});chart.update();}
  setEmptyState(initialHasData);

  buttons.forEach(button=>button.addEventListener('click',async()=>{
    if(isLoading)return;
    const step=Number(button.dataset.monthStep);
    if(step!==-1&&step!==1)return;
    const targetDate=new Date(Date.UTC(Number(selectedPeriod.year),Number(selectedPeriod.month)-1+step,1));
    const targetYear=targetDate.getUTCFullYear();
    const targetMonth=targetDate.getUTCMonth()+1;
    isLoading=true;
    buttons.forEach(item=>{item.disabled=true});
    const overlay=document.querySelector('.global-loading-overlay');
    if(overlay){
      overlay.classList.add('is-visible');
      overlay.setAttribute('aria-hidden','false');
      const title=overlay.querySelector('.global-loading-title');
      const description=overlay.querySelector('.global-loading-description');
      if(title)title.textContent='Memuat Data';
      if(description)description.textContent='Mengambil grafik SPK Close...';
    }
    try{
      const query=new URLSearchParams({page:'summary',period_year:String(targetYear),period_month:String(targetMonth)});
      const response=await fetch('/api?'+query,{credentials:'same-origin',headers:{Accept:'application/json'}});
      if(!response.ok)throw Error('Permintaan bulan gagal ('+response.status+')');
      const data=await response.json();
      if(data.error)throw Error(data.error);
      showChartData(data.empty?null:data);
      selectedPeriod={year:targetYear,month:targetMonth,label:formatPeriod(targetYear,targetMonth)};
      paint();
    }catch(error){
      console.error('Gagal memuat grafik bulan:',error);
      window.dispatchEvent(new CustomEvent('spk:notice',{detail:error.message}));
    }finally{
      isLoading=false;
      buttons.forEach(item=>{item.disabled=false});
      if(overlay){overlay.classList.remove('is-visible');overlay.setAttribute('aria-hidden','true')}
    }
  }));
})();
